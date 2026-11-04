using System.Data;
using FinPath.Api.Contracts;
using Microsoft.Data.SqlClient;
using FinPath.Api.Services;

namespace FinPath.Api.Repositories;

public class TrilhaRepository
{
    private readonly string _connectionString;

    public TrilhaRepository(IConfiguration configuration)
    {
        var connectionString =
            configuration.GetConnectionString("FinPath");

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "A connection string FinPath não foi configurada.");
        }

        _connectionString = connectionString;
    }

    public async Task<ProgressoTrilhaResponse?> ConsultarProgressoAsync(
        int usuarioId, int trilhaId, CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT t.Id, COUNT(a.Id), COUNT(p.AulaId)
            FROM dbo.Trilhas t
            LEFT JOIN dbo.Modulos m ON m.TrilhaId = t.Id
            LEFT JOIN dbo.Aulas a ON a.ModuloId = m.Id
            LEFT JOIN dbo.ProgressoAulas p ON p.AulaId = a.Id AND p.UsuarioId = @UsuarioId
            WHERE t.Id = @TrilhaId
            GROUP BY t.Id;
            """;
        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = usuarioId;
        command.Parameters.Add("@TrilhaId", SqlDbType.Int).Value = trilhaId;
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken)) return null;
        var total = reader.GetInt32(1);
        var concluidas = reader.GetInt32(2);
        return new ProgressoTrilhaResponse(reader.GetInt32(0), total, concluidas,
            total == 0 ? 0 : (int)Math.Round(100.0 * concluidas / total, MidpointRounding.AwayFromZero));
    }

    public async Task<TrilhaResponse?> BuscarRecomendadaAsync(
        int usuarioId,
        CancellationToken cancellationToken,
        int? trilhaId = null)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

        RecomendacaoTrilha? recomendacao = null;
        if (trilhaId is null)
        {
            await using var evolucao = connection.CreateCommand();
            evolucao.CommandText = """
                SELECT
                    (SELECT TOP (1) d.Nivel
                     FROM dbo.Diagnosticos d
                     WHERE d.UsuarioId = @UsuarioId
                     ORDER BY d.CriadoEm DESC, d.Id DESC),
                    COALESCE(MAX(CASE t.Nivel
                        WHEN N'Iniciante' THEN 1
                        WHEN N'Intermediário' THEN 2
                        WHEN N'Avançado' THEN 3
                        ELSE 0 END), 0)
                FROM dbo.TentativasQuizTrilha tentativa
                INNER JOIN dbo.QuizzesTrilha quiz ON quiz.Id = tentativa.QuizTrilhaId
                INNER JOIN dbo.Trilhas t ON t.Id = quiz.TrilhaId
                WHERE tentativa.UsuarioId = @UsuarioId
                  AND tentativa.Status = N'Concluida'
                  AND tentativa.Aprovado = 1;
                """;
            evolucao.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = usuarioId;
            await using var evolucaoReader = await evolucao.ExecuteReaderAsync(cancellationToken);
            await evolucaoReader.ReadAsync(cancellationToken);
            recomendacao = ProgressaoTrilha.Definir(
                evolucaoReader.IsDBNull(0) ? null : evolucaoReader.GetString(0),
                evolucaoReader.GetInt32(1));
            if (recomendacao.Nivel is null) return null;
        }

        await using var command = connection.CreateCommand();

       command.CommandText = """
    SELECT
        t.Id,
        t.Nivel,
        t.Titulo,
        t.Descricao,
        m.Id,
        m.Titulo,
        m.Descricao,
        m.Ordem,
        (
            SELECT COUNT(*)
            FROM dbo.Aulas a
            WHERE a.ModuloId = m.Id
        ) AS TotalAulas,
        (
            SELECT COUNT(*)
            FROM dbo.Aulas a
            INNER JOIN dbo.ProgressoAulas p
                ON p.AulaId = a.Id
               AND p.UsuarioId = @UsuarioId
            WHERE a.ModuloId = m.Id
        ) AS AulasConcluidas
    FROM dbo.Trilhas t
    LEFT JOIN dbo.Modulos m ON m.TrilhaId = t.Id
    WHERE (@TrilhaId IS NOT NULL AND t.Id = @TrilhaId)
       OR (@TrilhaId IS NULL AND t.Nivel = @NivelRecomendado)
    ORDER BY m.Ordem;
    """;

        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value =
            usuarioId;
        command.Parameters.Add("@TrilhaId", SqlDbType.Int).Value =
            (object?)trilhaId ?? DBNull.Value;
        command.Parameters.Add("@NivelRecomendado", SqlDbType.NVarChar, 30).Value =
            (object?)recomendacao?.Nivel ?? DBNull.Value;

        await using var reader =
            await command.ExecuteReaderAsync(cancellationToken);

        TrilhaResponse? trilha = null;

        while (await reader.ReadAsync(cancellationToken))
        {
            trilha ??= new TrilhaResponse(
                reader.GetInt32(0),
                reader.GetString(1),
                reader.GetString(2),
                reader.GetString(3),
                new List<ModuloResponse>(),
                recomendacao?.Origem,
                recomendacao?.PercursoConcluido ?? false
            );

            if (!reader.IsDBNull(4))
            {
                trilha.Modulos.Add(new ModuloResponse(
                    reader.GetInt32(4),
                    reader.GetString(5),
                    reader.GetString(6),
                    reader.GetInt32(7),
                    reader.GetInt32(8),
                    reader.GetInt32(9)
                ));
            }
        }

        return trilha;
    }
}
