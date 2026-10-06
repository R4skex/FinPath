using System.Data;
using FinPath.Api.Contracts;
using Microsoft.Data.SqlClient;

namespace FinPath.Api.Repositories;

public class DiagnosticoRepository
{
    private readonly string _connectionString;

    public DiagnosticoRepository(IConfiguration configuration)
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

    public async Task<int> SalvarAsync(
        int usuarioId,
        DiagnosticoResponse resultado,
        List<RespostaRequest> respostas,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

        using var transaction = connection.BeginTransaction();

        await using var command = connection.CreateCommand();
        command.Transaction = transaction;

        command.CommandText = """
            INSERT INTO dbo.Diagnosticos
                (UsuarioId, Acertos, TotalPerguntas, Percentual, Nivel)
            OUTPUT INSERTED.Id
            VALUES
                (@UsuarioId, @Acertos, @Total, @Percentual, @Nivel);
            """;

        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value =
            usuarioId;
        command.Parameters.Add("@Acertos", SqlDbType.Int).Value =
            resultado.Score;
        command.Parameters.Add("@Total", SqlDbType.Int).Value =
            resultado.Total;
        command.Parameters.Add("@Percentual", SqlDbType.Int).Value =
            resultado.Percentage;
        command.Parameters.Add("@Nivel", SqlDbType.NVarChar, 30).Value =
            resultado.Level;

        var id = Convert.ToInt32(
            await command.ExecuteScalarAsync(cancellationToken));

        for (var index = 0; index < respostas.Count; index++)
        {
            var resposta = respostas[index];

            await using var answerCommand = connection.CreateCommand();
            answerCommand.Transaction = transaction;

            answerCommand.CommandText = """
                INSERT INTO dbo.RespostasDiagnostico
                    (DiagnosticoId, PerguntaId, AlternativaId, Correta)
                VALUES
                    (@DiagnosticoId, @PerguntaId, @AlternativaId, @Correta);
                """;

            answerCommand.Parameters.Add(
                "@DiagnosticoId", SqlDbType.Int).Value = id;

            answerCommand.Parameters.Add(
                "@PerguntaId", SqlDbType.Int).Value = resposta.PerguntaId;

            answerCommand.Parameters.Add(
                "@AlternativaId", SqlDbType.Int).Value =
                resposta.AlternativaId;

            answerCommand.Parameters.Add(
                "@Correta", SqlDbType.Bit).Value =
                resultado.Topics[index].Correct;

            await answerCommand.ExecuteNonQueryAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);

        return id;
    }
    public async Task<List<HistoricoDiagnosticoResponse>> ListarPorUsuarioAsync(
    int usuarioId,
    CancellationToken cancellationToken)
{
    await using var connection = new SqlConnection(_connectionString);
    await connection.OpenAsync(cancellationToken);

    await using var command = connection.CreateCommand();

    command.CommandText = """
        SELECT
            Id,
            Acertos,
            TotalPerguntas,
            Percentual,
            Nivel,
            CriadoEm
        FROM dbo.Diagnosticos
        WHERE UsuarioId = @UsuarioId
        ORDER BY CriadoEm DESC, Id DESC;
        """;

    command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = usuarioId;

    await using var reader =
        await command.ExecuteReaderAsync(cancellationToken);

    var historico = new List<HistoricoDiagnosticoResponse>();

    while (await reader.ReadAsync(cancellationToken))
    {
        historico.Add(new HistoricoDiagnosticoResponse(
            reader.GetInt32(0),
            reader.GetInt32(1),
            reader.GetInt32(2),
            reader.GetInt32(3),
            reader.GetString(4),
            DateTime.SpecifyKind(reader.GetDateTime(5), DateTimeKind.Utc)
        ));
    }

    return historico;
}
}