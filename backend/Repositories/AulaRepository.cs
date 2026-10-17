using System.Data;
using FinPath.Api.Contracts;
using Microsoft.Data.SqlClient;

namespace FinPath.Api.Repositories;

public class AulaRepository
{
    private readonly string _connectionString;

    public AulaRepository(IConfiguration configuration)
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

    public async Task<List<AulaResumoResponse>> ListarPorModuloAsync(
        int moduloId,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

        await using var command = connection.CreateCommand();

        command.CommandText = """
            SELECT Id, ModuloId, Titulo, Ordem
            FROM dbo.Aulas
            WHERE ModuloId = @ModuloId
            ORDER BY Ordem, Id;
            """;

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
                reader.GetInt32(3)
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
                a.Conteudo,
                a.Ordem
            FROM dbo.Aulas a
            INNER JOIN dbo.Modulos m ON m.Id = a.ModuloId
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
            reader.GetString(4),
            reader.GetInt32(5)
        );
    }
}