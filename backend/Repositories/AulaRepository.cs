using System.Data;
using FinPath.Api.Contracts;
using Microsoft.Data.SqlClient;
using FinPath.Api.Services;

namespace FinPath.Api.Repositories;

public class AulaRepository
{
    private readonly string _connectionString;
    private readonly AulaCatalogo _catalogo;

    public AulaRepository(IConfiguration configuration, AulaCatalogo catalogo)
    {
        var connectionString =
            configuration.GetConnectionString("FinPath");

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "A connection string FinPath não foi configurada.");
        }

        _connectionString = connectionString;
        _catalogo = catalogo;
    }

    public async Task<List<AulaResumoResponse>> ListarPorModuloAsync(
    int usuarioId,
    int moduloId,
    CancellationToken cancellationToken)
{
    await using var connection = new SqlConnection(_connectionString);
    await connection.OpenAsync(cancellationToken);

    await using var command = connection.CreateCommand();

    command.CommandText = """
        SELECT
            a.Id,
            a.ModuloId,
            a.Titulo,
            a.Ordem,
            CAST(
                CASE WHEN p.AulaId IS NULL THEN 0 ELSE 1 END
                AS BIT
            ) AS Concluida
        FROM dbo.Aulas a
        LEFT JOIN dbo.ProgressoAulas p
            ON p.AulaId = a.Id
           AND p.UsuarioId = @UsuarioId
        WHERE a.ModuloId = @ModuloId
        ORDER BY a.Ordem, a.Id;
        """;

    command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value =
        usuarioId;

    command.Parameters.Add("@ModuloId", SqlDbType.Int).Value =
        moduloId;

    await using var reader =
        await command.ExecuteReaderAsync(cancellationToken);

    var aulas = new List<AulaResumoResponse>();

    while (await reader.ReadAsync(cancellationToken))
    {
        aulas.Add(new AulaResumoResponse(
            reader.GetInt32(0),
            reader.GetInt32(1),
            reader.GetString(2),
            reader.GetInt32(3),
            reader.GetBoolean(4),
            _catalogo.ObterPagina(reader.GetInt32(0), reader.GetInt32(1))
        ));
    }

    return aulas;
}

    public async Task<AulaResponse?> BuscarPorIdAsync(
        int aulaId,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

        await using var command = connection.CreateCommand();

        command.CommandText = """
            SELECT
                a.Id,
                a.ModuloId,
                m.Titulo,
                a.Titulo,
                a.Ordem,
                t.Id,
                t.Titulo,
                t.Nivel
            FROM dbo.Aulas a
            INNER JOIN dbo.Modulos m ON m.Id = a.ModuloId
            INNER JOIN dbo.Trilhas t ON t.Id = m.TrilhaId
            WHERE a.Id = @AulaId;
            """;

        command.Parameters.Add("@AulaId", SqlDbType.Int).Value = aulaId;

        await using var reader =
            await command.ExecuteReaderAsync(cancellationToken);

        if (!await reader.ReadAsync(cancellationToken))
            return null;

        return new AulaResponse(
            reader.GetInt32(0),
            reader.GetInt32(1),
            reader.GetString(2),
            reader.GetString(3),
            _catalogo.ObterPagina(reader.GetInt32(0), reader.GetInt32(1)),
            reader.GetInt32(4),
            reader.GetInt32(5),
            reader.GetString(6),
            reader.GetString(7),
            _catalogo.ObterMaterial(reader.GetInt32(0), reader.GetInt32(1))
        );
    }
}
