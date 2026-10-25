-- Complementa o quiz de Matemática financeira básica, incluindo a aula de SAC e Price.
-- Mantém as questões 1 a 5, seus IDs e as tentativas anteriores. Total final: 10 questões.
-- Pode ser executado novamente sem duplicar perguntas ou alternativas.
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
    WHERE q.ModuloId = 2
      AND m.Titulo = N'Matemática financeira básica'
      AND t.Nivel = N'Iniciante';

    IF @QuizId IS NULL
        THROW 50001, N'O quiz de Matemática financeira básica não foi encontrado.', 1;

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
     N'R$ 1.000 são aplicados a juros simples de 2% ao mês durante três meses. Sem impostos, custos ou novos aportes, qual é o montante ao final?',
     N'Nos juros simples, M = C x (1 + i x n). Assim, M = 1.000 x (1 + 0,02 x 3) = R$ 1.060. Os juros somam R$ 60 e são calculados sobre o capital inicial.',
     N'R$ 1.061,21, pois os juros devem ser incorporados ao saldo a cada mês.',
     N'R$ 1.020, pois basta considerar um mês de juros.',
     N'R$ 1.060, com R$ 60 de juros sobre o capital inicial.',
     N'R$ 60, pois o montante inclui somente os juros.', 3),
    (7,
     N'Uma taxa passou de 10% para 12%. Qual é a diferença em pontos percentuais e qual é o aumento relativo dessa taxa?',
     N'A diferença é de 12% - 10% = 2 pontos percentuais. O aumento relativo usa a taxa inicial como base: (12 / 10 - 1) x 100 = 20%. Pontos percentuais e variação percentual expressam comparações diferentes.',
     N'2 pontos percentuais e aumento relativo de 20%.',
     N'2 pontos percentuais e aumento relativo de 2%.',
     N'20 pontos percentuais e aumento relativo de 2%.',
     N'12 pontos percentuais e aumento relativo de 10%.', 1),
    (8,
     N'Um financiamento de R$ 2.000 será pago em quatro meses pelo SAC, a 1% ao mês, com o primeiro pagamento após um mês. Sem correção, tarifas, seguros ou tributos, qual é a primeira prestação?',
     N'No SAC, a amortização é R$ 2.000 / 4 = R$ 500 por mês. Os juros iniciais são 1% de R$ 2.000 = R$ 20. A primeira prestação é R$ 500 + R$ 20 = R$ 520; após esse pagamento, o saldo devedor é R$ 1.500.',
     N'R$ 500, pois a prestação considera somente a amortização.',
     N'R$ 20, pois a primeira prestação considera somente os juros.',
     N'R$ 505, pois os juros iniciais incidem sobre a amortização de R$ 500.',
     N'R$ 520, somando R$ 500 de amortização e R$ 20 de juros.', 4),
    (9,
     N'No modelo básico da Tabela Price, com taxa positiva e fixa, pagamentos em intervalos iguais e sem correção ou custos adicionais, como evoluem as prestações e sua composição?',
     N'No modelo Price descrito, a prestação de amortização e juros é constante, desconsiderando ajustes de centavos. Como o saldo devedor diminui, os juros de cada período caem e a parte da prestação destinada à amortização aumenta. Encargos adicionais ou indexadores de contratos reais podem alterar o valor cobrado.',
     N'A amortização é constante e as prestações diminuem, como ocorre no SAC simplificado.',
     N'A prestação é constante; os juros diminuem e a amortização aumenta.',
     N'A prestação é constante e sua divisão entre juros e amortização nunca muda.',
     N'Os juros aumentam e a amortização diminui a cada pagamento.', 2),
    (10,
     N'Um financiamento Price tem saldo devedor inicial de R$ 3.000, taxa de 1% ao mês e primeira prestação de R$ 1.020,07 após um mês. Sem outros encargos, quanto dessa prestação amortiza a dívida?',
     N'Os juros do primeiro mês são R$ 3.000 x 0,01 = R$ 30. A amortização é a prestação menos os juros: R$ 1.020,07 - R$ 30 = R$ 990,07. O saldo após o pagamento passa a R$ 2.009,93.',
     N'R$ 1.020,07, pois toda a prestação reduz o principal.',
     N'R$ 30, pois os juros e a amortização são a mesma parcela.',
     N'R$ 990,07, após descontar os R$ 30 de juros da prestação.',
     N'R$ 1.050,07, pois é necessário somar os juros à prestação informada.', 3);

    -- Não sobrescreve outras perguntas que eventualmente já ocupem essas ordens.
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
