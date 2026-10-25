using System.Data;
using FinPath.Api.Contracts;
using Microsoft.Data.SqlClient;

namespace FinPath.Api.Repositories;

public class QuizRepository
{
    private const int MaximoQuestoes = 10;
    private readonly string _connectionString;

    public QuizRepository(IConfiguration configuration)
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

    public async Task<QuizResponse?> BuscarPorModuloAsync(
        int moduloId,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

        await using var command = connection.CreateCommand();

        command.CommandText = """
            SELECT
                quiz.Id,
                quiz.ModuloId,
                quiz.Titulo,
                quiz.PercentualAprovacao,
                q.Id,
                q.Enunciado,
                q.Ordem,
                a.Id,
                a.Texto
            FROM dbo.Quizzes quiz
            LEFT JOIN dbo.QuestoesQuiz q ON q.QuizId = quiz.Id
            LEFT JOIN dbo.AlternativasQuiz a ON a.QuestaoId = q.Id
            WHERE quiz.ModuloId = @ModuloId
            ORDER BY q.Ordem, a.Ordem;
            """;

        command.Parameters.Add("@ModuloId", SqlDbType.Int).Value =
            moduloId;

        await using var reader =
            await command.ExecuteReaderAsync(cancellationToken);

        QuizResponse? quiz = null;
        var questoesPorId = new Dictionary<int, QuestaoQuizResponse>();

        while (await reader.ReadAsync(cancellationToken))
        {
            quiz ??= new QuizResponse(
                reader.GetInt32(0),
                reader.GetInt32(1),
                reader.GetString(2),
                reader.GetInt32(3),
                new List<QuestaoQuizResponse>()
            );

            if (reader.IsDBNull(4))
                continue;

            var questaoId = reader.GetInt32(4);

            if (!questoesPorId.TryGetValue(questaoId, out var questao))
            {
                questao = new QuestaoQuizResponse(
                    questaoId,
                    reader.GetString(5),
                    reader.GetInt32(6),
                    new List<AlternativaQuizResponse>()
                );

                questoesPorId.Add(questaoId, questao);
                quiz.Questoes.Add(questao);
            }

            if (!reader.IsDBNull(7))
            {
                questao.Alternativas.Add(new AlternativaQuizResponse(
                    reader.GetInt32(7),
                    reader.GetString(8)
                ));
            }
        }

        if (quiz is not null &&
            (quiz.Questoes.Count == 0 || quiz.Questoes.Count > MaximoQuestoes ||
             quiz.Questoes.Any(q => q.Alternativas.Count < 2)))
        {
            throw new InvalidOperationException(
                "O quiz deve ter entre 1 e 10 questões, com pelo menos duas alternativas por questão.");
        }

        return quiz;
    }

    public async Task<QuizResultadoResponse?> CorrigirAsync(
        int quizId,
        int usuarioId,
        List<RespostaQuizRequest> respostas,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

        // Mantém a configuração consistente durante a correção e gravação.
        using var transaction = connection.BeginTransaction(
            IsolationLevel.Serializable);

        int percentualAprovacao;

        await using (var quizCommand = connection.CreateCommand())
        {
            quizCommand.Transaction = transaction;
            quizCommand.CommandText = """
                SELECT PercentualAprovacao
                FROM dbo.Quizzes
                WHERE Id = @QuizId;
                """;

            quizCommand.Parameters.Add("@QuizId", SqlDbType.Int).Value = quizId;

            var valor = await quizCommand.ExecuteScalarAsync(cancellationToken);
            if (valor is null)
                return null;

            percentualAprovacao = Convert.ToInt32(valor);
        }

        var questoes = new Dictionary<
            int, (string Explicacao, Dictionary<int, bool> Alternativas)>();

        await using (var command = connection.CreateCommand())
        {
            command.Transaction = transaction;
            command.CommandText = """
                SELECT q.Id, q.Explicacao, a.Id, a.Correta
                FROM dbo.QuestoesQuiz q
                LEFT JOIN dbo.AlternativasQuiz a ON a.QuestaoId = q.Id
                WHERE q.QuizId = @QuizId
                ORDER BY q.Ordem, a.Ordem;
                """;

            command.Parameters.Add("@QuizId", SqlDbType.Int).Value = quizId;

            await using var reader =
                await command.ExecuteReaderAsync(cancellationToken);

            while (await reader.ReadAsync(cancellationToken))
            {
                var questaoId = reader.GetInt32(0);
                if (!questoes.ContainsKey(questaoId))
                {
                    questoes.Add(questaoId,
                        (reader.GetString(1), new Dictionary<int, bool>()));
                }

                if (!reader.IsDBNull(2))
                {
                    questoes[questaoId].Alternativas.Add(
                        reader.GetInt32(2), reader.GetBoolean(3));
                }
            }
        }

        if (questoes.Count == 0 || questoes.Count > MaximoQuestoes ||
            questoes.Values.Any(q =>
                q.Alternativas.Count < 2 ||
                q.Alternativas.Values.Count(correta => correta) != 1))
        {
            throw new InvalidOperationException(
                "O quiz está com uma configuração inválida.");
        }

        if (respostas.Count != questoes.Count ||
            respostas.Select(r => r.QuestaoId).Distinct().Count() != questoes.Count)
        {
            throw new ArgumentException(
                "Envie exatamente uma resposta para cada questão.");
        }

        var acertos = 0;
        var correcoes = new List<CorrecaoQuestaoQuizResponse>();

        foreach (var resposta in respostas)
        {
            if (!questoes.TryGetValue(resposta.QuestaoId, out var questao) ||
                !questao.Alternativas.TryGetValue(resposta.AlternativaId, out var correta))
            {
                throw new ArgumentException(
                    "Uma questão ou alternativa enviada é inválida.");
            }

            if (correta)
                acertos++;

            correcoes.Add(new CorrecaoQuestaoQuizResponse(
                resposta.QuestaoId, correta, questao.Explicacao));
        }

        var percentual = Math.Round(acertos * 100m / questoes.Count, 2);
        // Compara a proporção exata antes do arredondamento de exibição.
        var aprovado =
            acertos * 100m >= percentualAprovacao * (decimal)questoes.Count;

        await using var insertCommand = connection.CreateCommand();
        insertCommand.Transaction = transaction;
        insertCommand.CommandText = """
            INSERT INTO dbo.TentativasQuiz
                (
                    UsuarioId, QuizId, Acertos, TotalQuestoes,
                    Percentual, PercentualAprovacao, Aprovado
                )
            OUTPUT INSERTED.Id
            VALUES
                (
                    @UsuarioId, @QuizId, @Acertos, @Total,
                    @Percentual, @PercentualAprovacao, @Aprovado
                );
            """;

        insertCommand.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = usuarioId;
        insertCommand.Parameters.Add("@QuizId", SqlDbType.Int).Value = quizId;
        insertCommand.Parameters.Add("@Acertos", SqlDbType.Int).Value = acertos;
        insertCommand.Parameters.Add("@Total", SqlDbType.Int).Value = questoes.Count;

        var percentualParameter = insertCommand.Parameters.Add(
            "@Percentual", SqlDbType.Decimal);
        percentualParameter.Precision = 5;
        percentualParameter.Scale = 2;
        percentualParameter.Value = percentual;

        insertCommand.Parameters.Add("@PercentualAprovacao", SqlDbType.Int).Value =
            percentualAprovacao;
        insertCommand.Parameters.Add("@Aprovado", SqlDbType.Bit).Value = aprovado;

        var tentativaId = Convert.ToInt32(
            await insertCommand.ExecuteScalarAsync(cancellationToken));

        await transaction.CommitAsync(cancellationToken);

        return new QuizResultadoResponse(
            tentativaId, quizId, acertos, questoes.Count, percentual,
            percentualAprovacao, aprovado, correcoes);
    }
}
