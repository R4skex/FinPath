using System.Data;
using FinPath.Api.Contracts;
using Microsoft.Data.SqlClient;

namespace FinPath.Api.Repositories;

public class QuizTrilhaRepository
{
    private readonly string _connectionString;

    public QuizTrilhaRepository(IConfiguration configuration)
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

    public async Task<QuizTrilhaResponse?> IniciarOuRetomarAsync(
        int usuarioId,
        int trilhaId,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

        using var transaction = connection.BeginTransaction(
            IsolationLevel.Serializable);

        await using var command = connection.CreateCommand();
        command.Transaction = transaction;

        command.CommandText = """
            SET NOCOUNT ON;
            SET XACT_ABORT ON;

            -- Serializa a criação das tentativas desta trilha.
            DECLARE @LockResult INT;
            DECLARE @LockResource NVARCHAR(255) =
                CONCAT(N'finpath:quiz-trilha:', @TrilhaId);

            EXEC @LockResult = sys.sp_getapplock
                @Resource = @LockResource,
                @LockMode = 'Exclusive',
                @LockOwner = 'Transaction',
                @LockTimeout = 10000;

            IF @LockResult < 0
                THROW 51000,
                    N'Não foi possível iniciar a tentativa. Tente novamente.',
                    1;

            DECLARE @QuizId INT;
            DECLARE @PercentualAprovacao INT;
            DECLARE @TentativaId INT;

            SELECT
                @QuizId = Id,
                @PercentualAprovacao = PercentualAprovacao
            FROM dbo.QuizzesTrilha
            WHERE TrilhaId = @TrilhaId;

            -- Nenhuma avaliação cadastrada para esta trilha.
            IF @QuizId IS NULL
                RETURN;

            SELECT @TentativaId = Id
            FROM dbo.TentativasQuizTrilha
            WHERE UsuarioId = @UsuarioId
              AND QuizTrilhaId = @QuizId
              AND Status = N'EmAndamento';

            IF @TentativaId IS NULL
            BEGIN
                DECLARE @Regras TABLE (
                    OrdemModulo INT PRIMARY KEY,
                    Quantidade INT NOT NULL
                );

                IF @TrilhaId = 1
                BEGIN
                    -- Mantém a distribuição da trilha iniciante.
                    INSERT INTO @Regras (OrdemModulo, Quantidade)
                    VALUES
                        (1, 4),
                        (2, 5),
                        (3, 4),
                        (4, 4),
                        (5, 4),
                        (6, 4);
                END
                ELSE IF @TrilhaId = 2
                BEGIN
                    -- Contempla os nove módulos da trilha intermediária.
                    INSERT INTO @Regras (OrdemModulo, Quantidade)
                    VALUES
                        (1, 3),
                        (2, 3),
                        (3, 3),
                        (4, 3),
                        (5, 3),
                        (6, 3),
                        (7, 3),
                        (8, 2),
                        (9, 2);
                END
                ELSE IF @TrilhaId = 3
                BEGIN
                    -- Contempla os seis módulos da trilha avançada.
                    INSERT INTO @Regras (OrdemModulo, Quantidade)
                    VALUES
                        (1, 4), -- Avaliação de renda fixa
                        (2, 4), -- Avaliação de ações
                        (3, 4), -- Risco e retorno avançado
                        (4, 4), -- Teoria de carteiras
                        (5, 4), -- CAPM e precificação de ativos
                        (6, 5); -- Derivativos
                END
                ELSE
                BEGIN
                    THROW 51001,
                        N'Esta trilha ainda não possui distribuição de questões configurada.',
                        1;
                END;

                -- Considera somente questões ativas e válidas.
                SELECT
                    q.Id,
                    q.ModuloId,
                    m.Titulo AS ModuloTitulo,
                    m.Ordem AS OrdemModulo,
                    q.Enunciado,
                    q.Explicacao
                INTO #BancoValido
                FROM dbo.QuestoesQuizTrilha q
                INNER JOIN dbo.Modulos m
                    ON m.Id = q.ModuloId
                   AND m.TrilhaId = @TrilhaId
                WHERE q.QuizTrilhaId = @QuizId
                  AND q.Ativa = 1
                  AND (
                      SELECT COUNT(*)
                      FROM dbo.AlternativasQuizTrilha a
                      WHERE a.QuestaoId = q.Id
                  ) = 4
                  AND (
                      SELECT COUNT(*)
                      FROM dbo.AlternativasQuizTrilha a
                      WHERE a.QuestaoId = q.Id
                        AND a.Correta = 1
                  ) = 1;

                IF EXISTS (
                    SELECT 1
                    FROM @Regras r
                    WHERE (
                        SELECT COUNT(*)
                        FROM #BancoValido b
                        WHERE b.OrdemModulo = r.OrdemModulo
                    ) < r.Quantidade
                )
                    THROW 51001,
                        N'Não há questões válidas suficientes em um dos módulos.',
                        1;

                -- Sorteia dentro de cada módulo e depois
                -- embaralha a ordem geral das 25 questões.
                ;WITH Candidatas AS (
                    SELECT
                        b.*,
                        ROW_NUMBER() OVER (
                            PARTITION BY b.ModuloId
                            ORDER BY NEWID()
                        ) AS PosicaoModulo
                    FROM #BancoValido b
                )
                SELECT
                    c.Id AS QuestaoOriginalId,
                    c.ModuloId,
                    c.ModuloTitulo,
                    c.Enunciado,
                    c.Explicacao,
                    CONVERT(
                        INT,
                        ROW_NUMBER() OVER (ORDER BY NEWID())
                    ) AS Ordem
                INTO #Sorteadas
                FROM Candidatas c
                INNER JOIN @Regras r
                    ON r.OrdemModulo = c.OrdemModulo
                WHERE c.PosicaoModulo <= r.Quantidade;

                IF (SELECT COUNT(*) FROM #Sorteadas) <> 25
                    THROW 51002,
                        N'A avaliação deve selecionar exatamente 25 questões.',
                        1;

                INSERT INTO dbo.TentativasQuizTrilha (
                    UsuarioId,
                    QuizTrilhaId,
                    TotalQuestoes,
                    PercentualAprovacao,
                    Status
                )
                VALUES (
                    @UsuarioId,
                    @QuizId,
                    25,
                    @PercentualAprovacao,
                    N'EmAndamento'
                );

                SET @TentativaId =
                    CONVERT(INT, SCOPE_IDENTITY());

                DECLARE @Mapa TABLE (
                    QuestaoTentativaId INT,
                    QuestaoOriginalId INT
                );

                INSERT INTO dbo.QuestoesTentativaTrilha (
                    TentativaId,
                    QuestaoOriginalId,
                    ModuloId,
                    ModuloTitulo,
                    Enunciado,
                    Explicacao,
                    Ordem
                )
                OUTPUT
                    INSERTED.Id,
                    INSERTED.QuestaoOriginalId
                INTO @Mapa (
                    QuestaoTentativaId,
                    QuestaoOriginalId
                )
                SELECT
                    @TentativaId,
                    s.QuestaoOriginalId,
                    s.ModuloId,
                    s.ModuloTitulo,
                    s.Enunciado,
                    s.Explicacao,
                    s.Ordem
                FROM #Sorteadas s;

                -- Guarda também a ordem sorteada das alternativas.
                INSERT INTO dbo.AlternativasTentativaTrilha (
                    QuestaoTentativaId,
                    AlternativaOriginalId,
                    Texto,
                    Correta,
                    Ordem
                )
                SELECT
                    mapa.QuestaoTentativaId,
                    a.Id,
                    a.Texto,
                    a.Correta,
                    CONVERT(
                        INT,
                        ROW_NUMBER() OVER (
                            PARTITION BY mapa.QuestaoTentativaId
                            ORDER BY NEWID()
                        )
                    )
                FROM @Mapa mapa
                INNER JOIN dbo.AlternativasQuizTrilha a
                    ON a.QuestaoId = mapa.QuestaoOriginalId;
            END;

            -- Devolve as cópias sem gabarito nem explicações.
            SELECT
                tentativa.Id,
                tentativa.QuizTrilhaId,
                quiz.TrilhaId,
                quiz.Titulo,
                tentativa.PercentualAprovacao,
                tentativa.CriadoEm,
                questao.Id,
                questao.ModuloTitulo,
                questao.Enunciado,
                questao.Ordem,
                alternativa.Id,
                alternativa.Texto
            FROM dbo.TentativasQuizTrilha tentativa
            INNER JOIN dbo.QuizzesTrilha quiz
                ON quiz.Id = tentativa.QuizTrilhaId
            INNER JOIN dbo.QuestoesTentativaTrilha questao
                ON questao.TentativaId = tentativa.Id
            INNER JOIN dbo.AlternativasTentativaTrilha alternativa
                ON alternativa.QuestaoTentativaId = questao.Id
            WHERE tentativa.Id = @TentativaId
              AND tentativa.UsuarioId = @UsuarioId
            ORDER BY questao.Ordem, alternativa.Ordem;
            """;

        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value =
            usuarioId;

        command.Parameters.Add("@TrilhaId", SqlDbType.Int).Value =
            trilhaId;

        QuizTrilhaResponse? resultado = null;

        var questoesPorId =
            new Dictionary<int, QuestaoQuizTrilhaResponse>();

        await using (var reader =
            await command.ExecuteReaderAsync(cancellationToken))
        {
            while (await reader.ReadAsync(cancellationToken))
            {
                resultado ??= new QuizTrilhaResponse(
                    reader.GetInt32(0),
                    reader.GetInt32(1),
                    reader.GetInt32(2),
                    reader.GetString(3),
                    reader.GetInt32(4),
                    DateTime.SpecifyKind(
                        reader.GetDateTime(5),
                        DateTimeKind.Utc),
                    new List<QuestaoQuizTrilhaResponse>()
                );

                var questaoId = reader.GetInt32(6);

                if (!questoesPorId.TryGetValue(
                    questaoId, out var questao))
                {
                    questao = new QuestaoQuizTrilhaResponse(
                        questaoId,
                        reader.GetString(7),
                        reader.GetString(8),
                        reader.GetInt32(9),
                        new List<AlternativaQuizTrilhaResponse>()
                    );

                    questoesPorId.Add(questaoId, questao);
                    resultado.Questoes.Add(questao);
                }

                questao.Alternativas.Add(
                    new AlternativaQuizTrilhaResponse(
                        reader.GetInt32(10),
                        reader.GetString(11)
                    ));
            }
        }

        if (resultado is not null &&
            (resultado.Questoes.Count != 25 ||
             resultado.Questoes.Any(
                 q => q.Alternativas.Count != 4)))
        {
            throw new InvalidOperationException(
                "A tentativa não contém 25 questões válidas.");
        }

        await transaction.CommitAsync(cancellationToken);

        return resultado;
    }

    public async Task<QuizTrilhaResultadoResponse?> ConcluirAsync(
        int usuarioId,
        int tentativaId,
        List<RespostaQuizTrilhaRequest> respostas,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        using var transaction = connection.BeginTransaction(IsolationLevel.Serializable);
        await using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = """
            SET NOCOUNT ON;
            SET XACT_ABORT ON;

            DECLARE @Status NVARCHAR(20);
            DECLARE @Limite INT;

            SELECT @Status = Status, @Limite = PercentualAprovacao
            FROM dbo.TentativasQuizTrilha WITH (UPDLOCK, HOLDLOCK)
            WHERE Id = @TentativaId AND UsuarioId = @UsuarioId;

            IF @Status IS NULL
                RETURN;

            IF @Status = N'EmAndamento'
            BEGIN
                DECLARE @Enviadas TABLE (QuestaoId INT, AlternativaId INT);
                INSERT INTO @Enviadas (QuestaoId, AlternativaId)
                SELECT QuestaoId, AlternativaId
                FROM OPENJSON(@Respostas)
                WITH (
                    QuestaoId INT '$.QuestaoTentativaId',
                    AlternativaId INT '$.AlternativaTentativaId'
                );

                IF (SELECT COUNT(*) FROM @Enviadas) <> 25
                   OR (SELECT COUNT(DISTINCT QuestaoId) FROM @Enviadas) <> 25
                   OR EXISTS (
                       SELECT 1 FROM @Enviadas e
                       LEFT JOIN dbo.QuestoesTentativaTrilha q
                           ON q.Id = e.QuestaoId AND q.TentativaId = @TentativaId
                       LEFT JOIN dbo.AlternativasTentativaTrilha a
                           ON a.Id = e.AlternativaId AND a.QuestaoTentativaId = q.Id
                       WHERE q.Id IS NULL OR a.Id IS NULL
                   )
                    THROW 51010, N'Envie uma alternativa válida para cada uma das 25 questões desta tentativa.', 1;

                IF (SELECT COUNT(*) FROM dbo.QuestoesTentativaTrilha
                    WHERE TentativaId = @TentativaId) <> 25
                   OR EXISTS (
                       SELECT 1
                       FROM dbo.QuestoesTentativaTrilha q
                       LEFT JOIN dbo.AlternativasTentativaTrilha a ON a.QuestaoTentativaId = q.Id
                       WHERE q.TentativaId = @TentativaId
                       GROUP BY q.Id
                       HAVING COUNT(a.Id) <> 4
                           OR SUM(CASE WHEN a.Correta = 1 THEN 1 ELSE 0 END) <> 1
                   )
                    THROW 51011, N'A configuração da tentativa está incompleta.', 1;

                INSERT INTO dbo.RespostasTentativaTrilha
                    (QuestaoTentativaId, AlternativaTentativaId, Correta)
                SELECT e.QuestaoId, e.AlternativaId, a.Correta
                FROM @Enviadas e
                INNER JOIN dbo.AlternativasTentativaTrilha a
                    ON a.Id = e.AlternativaId AND a.QuestaoTentativaId = e.QuestaoId;

                DECLARE @Acertos INT = (
                    SELECT COUNT(*)
                    FROM dbo.RespostasTentativaTrilha r
                    INNER JOIN dbo.QuestoesTentativaTrilha q ON q.Id = r.QuestaoTentativaId
                    WHERE q.TentativaId = @TentativaId AND r.Correta = 1
                );

                UPDATE dbo.TentativasQuizTrilha
                SET Acertos = @Acertos,
                    Percentual = CAST(@Acertos * 100.0 / 25 AS DECIMAL(5,2)),
                    Aprovado = CASE WHEN @Acertos * 100 >= @Limite * 25 THEN 1 ELSE 0 END,
                    Status = N'Concluida',
                    ConcluidoEm = SYSUTCDATETIME()
                WHERE Id = @TentativaId AND UsuarioId = @UsuarioId;
            END;

            -- Uma repetição do envio devolve o resultado já salvo.
            SELECT t.Id, t.QuizTrilhaId, quiz.Titulo,
                   t.Acertos, t.TotalQuestoes, t.Percentual,
                   t.PercentualAprovacao, t.Aprovado, t.ConcluidoEm,
                   q.Id, q.Ordem, q.ModuloTitulo, q.Enunciado,
                   escolhida.Texto, gabarito.Texto, r.Correta, q.Explicacao
            FROM dbo.TentativasQuizTrilha t
            INNER JOIN dbo.QuizzesTrilha quiz ON quiz.Id = t.QuizTrilhaId
            INNER JOIN dbo.QuestoesTentativaTrilha q ON q.TentativaId = t.Id
            INNER JOIN dbo.RespostasTentativaTrilha r ON r.QuestaoTentativaId = q.Id
            INNER JOIN dbo.AlternativasTentativaTrilha escolhida
                ON escolhida.Id = r.AlternativaTentativaId AND escolhida.QuestaoTentativaId = q.Id
            INNER JOIN dbo.AlternativasTentativaTrilha gabarito
                ON gabarito.QuestaoTentativaId = q.Id AND gabarito.Correta = 1
            WHERE t.Id = @TentativaId AND t.UsuarioId = @UsuarioId
              AND t.Status = N'Concluida'
            ORDER BY q.Ordem;
            """;
        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = usuarioId;
        command.Parameters.Add("@TentativaId", SqlDbType.Int).Value = tentativaId;
        command.Parameters.Add("@Respostas", SqlDbType.NVarChar, -1).Value =
            System.Text.Json.JsonSerializer.Serialize(respostas);

        QuizTrilhaResultadoResponse? resultado = null;
        await using (var reader = await command.ExecuteReaderAsync(cancellationToken))
        {
            while (await reader.ReadAsync(cancellationToken))
            {
                resultado ??= new QuizTrilhaResultadoResponse(
                    reader.GetInt32(0), reader.GetInt32(1), reader.GetString(2),
                    reader.GetInt32(3), reader.GetInt32(4), reader.GetDecimal(5),
                    reader.GetInt32(6), reader.GetBoolean(7),
                    DateTime.SpecifyKind(reader.GetDateTime(8), DateTimeKind.Utc),
                    new List<CorrecaoQuestaoTrilhaResponse>());
                resultado.Questoes.Add(new CorrecaoQuestaoTrilhaResponse(
                    reader.GetInt32(9), reader.GetInt32(10), reader.GetString(11),
                    reader.GetString(12), reader.GetString(13), reader.GetString(14),
                    reader.GetBoolean(15), reader.GetString(16)));
            }
        }
        if (resultado is not null && resultado.Questoes.Count != 25)
            throw new InvalidOperationException("O resultado está incompleto.");

        await transaction.CommitAsync(cancellationToken);
        return resultado;
    }

    public async Task<List<HistoricoQuizTrilhaResponse>> ListarHistoricoAsync(
        int usuarioId, CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT t.Id, quiz.TrilhaId, trilha.Titulo, quiz.Titulo,
                   t.Acertos, t.TotalQuestoes, t.Percentual,
                   t.PercentualAprovacao, t.Aprovado, t.ConcluidoEm,
                   CAST(CASE WHEN
                       (SELECT COUNT(*) FROM dbo.QuestoesTentativaTrilha q
                        WHERE q.TentativaId = t.Id) = t.TotalQuestoes
                       AND
                       (SELECT COUNT(*) FROM dbo.RespostasTentativaTrilha r
                        INNER JOIN dbo.QuestoesTentativaTrilha q ON q.Id = r.QuestaoTentativaId
                        WHERE q.TentativaId = t.Id) = t.TotalQuestoes
                       THEN 1 ELSE 0 END AS BIT) AS RevisaoDisponivel
            FROM dbo.TentativasQuizTrilha t
            INNER JOIN dbo.QuizzesTrilha quiz ON quiz.Id = t.QuizTrilhaId
            INNER JOIN dbo.Trilhas trilha ON trilha.Id = quiz.TrilhaId
            WHERE t.UsuarioId = @UsuarioId AND t.Status = N'Concluida'
            ORDER BY t.ConcluidoEm DESC, t.Id DESC;
            """;
        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = usuarioId;
        var historico = new List<HistoricoQuizTrilhaResponse>();
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            historico.Add(new HistoricoQuizTrilhaResponse(
                reader.GetInt32(0), reader.GetInt32(1), reader.GetString(2), reader.GetString(3),
                reader.GetInt32(4), reader.GetInt32(5), reader.GetDecimal(6), reader.GetInt32(7),
                reader.GetBoolean(8), DateTime.SpecifyKind(reader.GetDateTime(9), DateTimeKind.Utc),
                reader.GetBoolean(10)));
        }
        return historico;
    }

    public async Task<QuizTrilhaResultadoResponse?> BuscarResultadoAsync(
        int usuarioId, int tentativaId, CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT t.Id, t.QuizTrilhaId, quiz.Titulo,
                   t.Acertos, t.TotalQuestoes, t.Percentual,
                   t.PercentualAprovacao, t.Aprovado, t.ConcluidoEm,
                   q.Id, q.Ordem, q.ModuloTitulo, q.Enunciado,
                   escolhida.Texto, gabarito.Texto, r.Correta, q.Explicacao
            FROM dbo.TentativasQuizTrilha t
            INNER JOIN dbo.QuizzesTrilha quiz ON quiz.Id = t.QuizTrilhaId
            INNER JOIN dbo.QuestoesTentativaTrilha q ON q.TentativaId = t.Id
            INNER JOIN dbo.RespostasTentativaTrilha r ON r.QuestaoTentativaId = q.Id
            INNER JOIN dbo.AlternativasTentativaTrilha escolhida
                ON escolhida.Id = r.AlternativaTentativaId AND escolhida.QuestaoTentativaId = q.Id
            INNER JOIN dbo.AlternativasTentativaTrilha gabarito
                ON gabarito.QuestaoTentativaId = q.Id AND gabarito.Correta = 1
            WHERE t.Id = @TentativaId AND t.UsuarioId = @UsuarioId
              AND t.Status = N'Concluida'
            ORDER BY q.Ordem;
            """;
        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = usuarioId;
        command.Parameters.Add("@TentativaId", SqlDbType.Int).Value = tentativaId;
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        QuizTrilhaResultadoResponse? resultado = null;
        while (await reader.ReadAsync(cancellationToken))
        {
            resultado ??= new QuizTrilhaResultadoResponse(
                reader.GetInt32(0), reader.GetInt32(1), reader.GetString(2),
                reader.GetInt32(3), reader.GetInt32(4), reader.GetDecimal(5),
                reader.GetInt32(6), reader.GetBoolean(7),
                DateTime.SpecifyKind(reader.GetDateTime(8), DateTimeKind.Utc),
                new List<CorrecaoQuestaoTrilhaResponse>());
            resultado.Questoes.Add(new CorrecaoQuestaoTrilhaResponse(
                reader.GetInt32(9), reader.GetInt32(10), reader.GetString(11),
                reader.GetString(12), reader.GetString(13), reader.GetString(14),
                reader.GetBoolean(15), reader.GetString(16)));
        }
        return resultado is not null && resultado.Questoes.Count == resultado.TotalQuestoes
            ? resultado : null;
    }
}
