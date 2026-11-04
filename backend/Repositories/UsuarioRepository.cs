using System.Data;
using Microsoft.Data.SqlClient;

namespace FinPath.Api.Repositories;

public record Usuario(
    int Id,
    string Nome,
    string Email,
    string SenhaHash
);

public class UsuarioRepository
{
    private readonly string _connectionString;

    public UsuarioRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("FinPath")
            ?? throw new InvalidOperationException(
                "A connection string FinPath não foi configurada.");
    }

    public async Task<Usuario?> BuscarPorEmailAsync(string email)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT Id, Nome, Email, SenhaHash
            FROM dbo.Usuarios
            WHERE Email = @Email;
            """;

        command.Parameters.Add("@Email", SqlDbType.NVarChar, 254).Value = email;

        await using var reader = await command.ExecuteReaderAsync();

        if (!await reader.ReadAsync())
            return null;

        return new Usuario(
            reader.GetInt32(0),
            reader.GetString(1),
            reader.GetString(2),
            reader.GetString(3)
        );
    }

    public async Task<bool> AtualizarAsync(
        int usuarioId, string nome, string email, CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var command = connection.CreateCommand();
        command.CommandText = """
            UPDATE dbo.Usuarios
            SET Nome = @Nome, Email = @Email
            WHERE Id = @UsuarioId;
            """;
        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = usuarioId;
        command.Parameters.Add("@Nome", SqlDbType.NVarChar, 150).Value = nome;
        command.Parameters.Add("@Email", SqlDbType.NVarChar, 254).Value = email;
        return await command.ExecuteNonQueryAsync(cancellationToken) == 1;
    }

    public async Task<int> CriarAsync(
        string nome,
        string email,
        string senhaHash)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        await using var command = connection.CreateCommand();
        command.CommandText = """
            INSERT INTO dbo.Usuarios (Nome, Email, SenhaHash)
            OUTPUT INSERTED.Id
            VALUES (@Nome, @Email, @SenhaHash);
            """;

        command.Parameters.Add("@Nome", SqlDbType.NVarChar, 150).Value = nome;
        command.Parameters.Add("@Email", SqlDbType.NVarChar, 254).Value = email;
        command.Parameters.Add("@SenhaHash", SqlDbType.NVarChar, 512).Value = senhaHash;

        var id = await command.ExecuteScalarAsync();

        return Convert.ToInt32(id);
    }
}
