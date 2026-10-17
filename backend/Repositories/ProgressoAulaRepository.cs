using System.Data;
using FinPath.Api.Contracts;
using Microsoft.Data.SqlClient;

namespace FinPath.Api.Repositories;

public class ProgressoAulaRepository
{
    private readonly string _connectionString;

    public ProgressoAulaRepository(IConfiguration configuration)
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

    public async Task<ProgressoAulaResponse?> ConsultarAsync(
        int usuarioId,
        int aulaId,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

        await using var command = connection.CreateCommand();

        command.CommandText = """
            SELECT a.Id, p.ConcluidoEm
            FROM dbo.Aulas a
            LEFT JOIN dbo.ProgressoAulas p
                ON p.AulaId = a.Id
               AND p.UsuarioId = @UsuarioId
            WHERE a.Id = @AulaId;
            """;

        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value =
            usuarioId;
        command.Parameters.Add("@AulaId", SqlDbType.Int).Value =
            aulaId;

        await using var reader =
            await command.ExecuteReaderAsync(cancellationToken);

        if (!await reader.ReadAsync(cancellationToken))
            return null;

        DateTime? concluidoEm = reader.IsDBNull(1)
            ? null
            : DateTime.SpecifyKind(
                reader.GetDateTime(1),
                DateTimeKind.Utc);

        return new ProgressoAulaResponse(
            reader.GetInt32(0),
            concluidoEm.HasValue,
            concluidoEm);
    }

    public async Task<ProgressoAulaResponse?> ConcluirAsync(
        int usuarioId,
        int aulaId,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

        await using var command = connection.CreateCommand();

        command.CommandText = """
            INSERT INTO dbo.ProgressoAulas (UsuarioId, AulaId)
            SELECT @UsuarioId, a.Id
            FROM dbo.Aulas a
            WHERE a.Id = @AulaId
              AND NOT EXISTS (
                  SELECT 1
                  FROM dbo.ProgressoAulas
                  WHERE UsuarioId = @UsuarioId
                    AND AulaId = @AulaId
              );
            """;

        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value =
            usuarioId;
        command.Parameters.Add("@AulaId", SqlDbType.Int).Value =
            aulaId;

        try
        {
            await command.ExecuteNonQueryAsync(cancellationToken);
        }
        catch (SqlException exception)
            when (exception.Number is 2601 or 2627)
        {
            // Duas requisições simultâneas podem tentar concluir
            // a mesma aula. A chave primária impede duplicação.
        }

        return await ConsultarAsync(
            usuarioId,
            aulaId,
            cancellationToken);
    }
}