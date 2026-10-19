using System.Data;
using FinPath.Api.Contracts;
using Microsoft.Data.SqlClient;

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

    public async Task<TrilhaResponse?> BuscarRecomendadaAsync(
        int usuarioId,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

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
    WHERE t.Nivel = (
        SELECT TOP (1) d.Nivel
        FROM dbo.Diagnosticos d
        WHERE d.UsuarioId = @UsuarioId
        ORDER BY d.CriadoEm DESC, d.Id DESC
    )
    ORDER BY m.Ordem;
    """;

        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value =
            usuarioId;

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
                new List<ModuloResponse>()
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