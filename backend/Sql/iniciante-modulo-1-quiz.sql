-- Complementa o quiz existente: duas questões por aula, dez no total.
-- As questões 1 a 5, os IDs existentes e as tentativas anteriores são preservados.
-- Pode ser executado novamente: as questões 6 a 10 não serão duplicadas.
SET NOCOUNT ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
SET XACT_ABORT ON;
SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;

BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @QuizId INT;
    SELECT @QuizId = q.Id
    FROM dbo.Quizzes q WITH (UPDLOCK, HOLDLOCK)
    INNER JOIN dbo.Modulos m ON m.Id = q.ModuloId
    INNER JOIN dbo.Trilhas t ON t.Id = m.TrilhaId
    WHERE q.ModuloId = 1
      AND m.Titulo = N'Organização financeira pessoal'
      AND t.Nivel = N'Iniciante';

    IF @QuizId IS NULL
        THROW 50001, N'O quiz de Organização financeira pessoal não foi encontrado.', 1;

    IF (SELECT COUNT(*) FROM dbo.QuestoesQuiz WHERE QuizId = @QuizId AND Ordem BETWEEN 1 AND 5) <> 5
        THROW 50002, N'As cinco questões originais devem existir antes desta atualização.', 1;

    IF EXISTS (SELECT 1 FROM dbo.QuestoesQuiz WHERE QuizId = @QuizId AND Ordem NOT BETWEEN 1 AND 10)
        THROW 50003, N'O quiz possui uma ordem inesperada. Nenhuma alteração foi aplicada.', 1;

    DECLARE @Novas TABLE (
        Ordem INT PRIMARY KEY,
        Enunciado NVARCHAR(1000),
        Explicacao NVARCHAR(1500),
        A NVARCHAR(500), B NVARCHAR(500), C NVARCHAR(500), D NVARCHAR(500),
        Correta INT CHECK (Correta BETWEEN 1 AND 4)
    );

    INSERT INTO @Novas (Ordem, Enunciado, Explicacao, A, B, C, D, Correta)
    VALUES
    (6,
     N'Ana tem R$ 500 disponíveis, precisa pagar R$ 800 no dia 5 e receberá R$ 3.000 no dia 10. Sem outras entradas, o que o fluxo de caixa mostra para o dia 5?',
     N'No dia 5, Ana terá R$ 500 para um pagamento de R$ 800: faltarão R$ 300. Um resultado positivo no mês não garante dinheiro disponível antes do recebimento; é preciso planejar também as datas.',
     N'Os R$ 3.000 do dia 10 já estão disponíveis para pagar a conta no dia 5.',
     N'O saldo do dia 5 será positivo em R$ 2.700, pois basta somar todos os valores do mês.',
     N'Faltarão R$ 300 na data do pagamento, mesmo com o recebimento previsto para depois.',
     N'O saldo inicial de R$ 500 não deve ser considerado no fluxo de caixa.', 3),
    (7,
     N'Uma família considera a alimentação uma necessidade, mas o valor gasto muda a cada mês. Como classificar essa despesa?',
     N'Necessidade ou desejo descreve a prioridade do gasto. Fixa ou variável descreve seu comportamento. A alimentação pode ser uma necessidade e, ao mesmo tempo, uma despesa variável.',
     N'É uma necessidade e uma despesa variável.',
     N'É uma despesa fixa, porque toda necessidade tem valor constante.',
     N'É um desejo, porque toda despesa variável é dispensável.',
     N'Deve ficar fora do orçamento, porque seu valor não é constante.', 1),
    (8,
     N'Uma pessoa tem um imóvel de valor elevado, pouco dinheiro em conta e uma despesa vencendo em três dias. Qual afirmação relaciona corretamente patrimônio e liquidez?',
     N'O patrimônio considera bens, direitos e obrigações. A liquidez considera o prazo e as condições para transformar um ativo em dinheiro. Um imóvel pode compor o patrimônio sem oferecer recursos imediatos para pagar uma conta.',
     N'O valor integral do imóvel pode ser tratado como dinheiro disponível hoje.',
     N'Possuir um imóvel elimina a necessidade de acompanhar o orçamento mensal.',
     N'Um bem só é um ativo quando pode ser vendido no mesmo dia.',
     N'Ter patrimônio não garante dinheiro disponível no vencimento, pois a venda do imóvel pode levar tempo.', 4),
    (9,
     N'Uma pessoa recebe R$ 3.000, gasta R$ 2.200 com despesas essenciais e já paga R$ 500 em parcelas. Se assumir outra parcela de R$ 250, qual avaliação é adequada?',
     N'Restam R$ 3.000 - R$ 2.200 - R$ 500 - R$ 250 = R$ 50. Essa margem ainda precisa comportar os demais gastos e imprevistos. Caber na conta, isoladamente, não garante uma dívida sustentável.',
     N'Restarão R$ 550, pois as parcelas antigas não precisam entrar no cálculo.',
     N'Restarão R$ 50, o que exige avaliar os demais gastos, os imprevistos e a estabilidade da renda.',
     N'Restarão R$ 300 depois da nova parcela, porque a sobra atual não muda.',
     N'A nova parcela é necessariamente sustentável porque foi aprovada pela instituição.', 2),
    (10,
     N'Uma meta custa R$ 2.400. A pessoa já tem R$ 600 separados para ela e quer completá-la em 12 meses. Sem rendimentos nem mudança de preço, quanto precisa guardar por mês?',
     N'Faltam R$ 2.400 - R$ 600 = R$ 1.800. Dividindo por 12 meses, a contribuição é de R$ 150 por mês. O valor deve ser revisto se o prazo, o preço ou as condições do orçamento mudarem.',
     N'R$ 200, pois o valor já guardado deve ser ignorado.',
     N'R$ 250, pois o valor já guardado deve ser somado ao objetivo.',
     N'R$ 150, pois faltam R$ 1.800 para alcançar a meta.',
     N'R$ 50, pois basta dividir os R$ 600 já guardados por 12.', 3);

    -- Se alguém já usou essas ordens para outras perguntas, não sobrescreve.
    IF EXISTS (
        SELECT 1 FROM dbo.QuestoesQuiz q
        INNER JOIN @Novas n ON n.Ordem = q.Ordem
        WHERE q.QuizId = @QuizId
          AND (q.Enunciado <> n.Enunciado OR q.Explicacao <> n.Explicacao)
    )
        THROW 50004, N'Uma ordem de 6 a 10 já está ocupada por outra questão. Nenhuma alteração foi aplicada.', 1;

    DECLARE @Inseridas TABLE (Id INT, Ordem INT);
    INSERT INTO dbo.QuestoesQuiz (QuizId, Enunciado, Explicacao, Ordem)
    OUTPUT INSERTED.Id, INSERTED.Ordem INTO @Inseridas
    SELECT @QuizId, n.Enunciado, n.Explicacao, n.Ordem
    FROM @Novas n
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.QuestoesQuiz q WHERE q.QuizId = @QuizId AND q.Ordem = n.Ordem
    );

    INSERT INTO dbo.AlternativasQuiz (QuestaoId, Texto, Correta, Ordem)
    SELECT i.Id, a.Texto, CAST(CASE WHEN a.Ordem = n.Correta THEN 1 ELSE 0 END AS BIT), a.Ordem
    FROM @Inseridas i
    INNER JOIN @Novas n ON n.Ordem = i.Ordem
    CROSS APPLY (VALUES (1, n.A), (2, n.B), (3, n.C), (4, n.D)) a(Ordem, Texto);

    IF (SELECT COUNT(*) FROM dbo.QuestoesQuiz WHERE QuizId = @QuizId) <> 10
        THROW 50005, N'O quiz deve terminar com exatamente dez questões.', 1;

    IF EXISTS (
        SELECT q.Id FROM dbo.QuestoesQuiz q
        LEFT JOIN dbo.AlternativasQuiz a ON a.QuestaoId = q.Id
        WHERE q.QuizId = @QuizId
        GROUP BY q.Id
        HAVING COUNT(a.Id) <> 4 OR SUM(CASE WHEN a.Correta = 1 THEN 1 ELSE 0 END) <> 1
    )
        THROW 50006, N'Cada questão deve ter quatro alternativas e uma única resposta correta.', 1;

    COMMIT TRANSACTION;
    SELECT @QuizId AS QuizId, 10 AS TotalQuestoes;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
