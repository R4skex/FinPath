-- Complementa o quiz de Primeiros investimentos, totalizando dez questões.
-- Mantém as questões 1 a 5, seus IDs e as tentativas anteriores.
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
    WHERE q.ModuloId = 1003
      AND m.Titulo = N'Primeiros investimentos'
      AND t.Nivel = N'Iniciante';

    IF @QuizId IS NULL
        THROW 50001, N'O quiz de Primeiros investimentos não foi encontrado.', 1;

    IF (SELECT COUNT(*) FROM dbo.QuestoesQuiz WHERE QuizId = @QuizId AND Ordem BETWEEN 1 AND 5) <> 5
        THROW 50002, N'As cinco questões originais devem existir antes desta atualização.', 1;

    IF EXISTS (SELECT 1 FROM dbo.QuestoesQuiz WHERE QuizId = @QuizId AND Ordem NOT BETWEEN 1 AND 10)
        THROW 50003, N'O quiz possui uma ordem inesperada. Nenhuma alteração foi aplicada.', 1;

    IF EXISTS (
        SELECT Ordem FROM dbo.QuestoesQuiz WHERE QuizId = @QuizId
        GROUP BY Ordem HAVING COUNT(*) > 1
    )
        THROW 50004, N'O quiz possui ordens duplicadas. Nenhuma alteração foi aplicada.', 1;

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
     N'Uma pessoa alcança o nível Avançado no diagnóstico educacional do FINPATH. O que esse resultado significa para a análise de seu perfil de investidor?',
     N'O diagnóstico do FINPATH avalia conhecimentos e orienta uma trilha de estudos. Ele não substitui a análise do perfil feita pela instituição financeira. Essa análise considera objetivos, situação financeira, conhecimento e experiência; conhecer investimentos não significa ter capacidade ou disposição para suportar qualquer perda.',
     N'A pessoa passa automaticamente a ter perfil arrojado em qualquer instituição financeira.',
     N'O resultado comprova que a pessoa consegue suportar qualquer perda financeira.',
     N'A pessoa pode dispensar a avaliação de prazo e liquidez de seus objetivos.',
     N'O resultado orienta os estudos, mas não substitui a análise de objetivos, situação financeira, conhecimento e experiência.', 4),
    (7,
     N'Uma pessoa aplica em um CDB elegível à garantia do FGC, mas o contrato permite resgate apenas no vencimento. Ela precisa usar o dinheiro antes dessa data. Qual interpretação é adequada?',
     N'A existência de garantia do FGC não altera as condições de resgate do CDB. A garantia cobre créditos elegíveis nas situações, condições e limites previstos em seu regulamento; não funciona como resgate imediato nem elimina todos os riscos da aplicação. A necessidade de usar o dinheiro antes do prazo exige avaliar a liquidez do produto.',
     N'A garantia não transforma o CDB em uma aplicação de resgate imediato; é necessário observar as condições de liquidez.',
     N'A garantia obriga a liberação imediata do dinheiro sempre que o investidor precisar.',
     N'Todo CDB coberto pelo FGC pode ser resgatado diariamente, independentemente do contrato.',
     N'A cobertura elimina os riscos de crédito, mercado e liquidez em qualquer situação.', 1),
    (8,
     N'Um título possui remuneração contratada pela variação do IPCA mais uma taxa fixa. Como essa regra deve ser classificada?',
     N'O título possui remuneração híbrida de renda fixa: combina a variação de um índice de preços com uma taxa fixa contratada. A regra de remuneração é definida, mas o valor futuro depende, entre outros fatores, da evolução do índice. Isso não torna o título renda variável nem garante preço constante em uma venda antecipada.',
     N'É renda variável, pois qualquer referência à inflação transforma o título em uma ação.',
     N'É renda fixa com remuneração híbrida, pois combina um indexador e uma taxa fixa contratada.',
     N'É renda fixa puramente prefixada, com valor final independente da variação do IPCA.',
     N'É uma aplicação cujo preço de venda permanece constante em qualquer data.', 2),
    (9,
     N'Em uma simulação, uma aplicação única de R$ 2.000 gera R$ 240 de rendimento bruto. Os impostos e custos do período somam R$ 60. Sem outros aportes, retiradas ou pagamentos, qual é a rentabilidade líquida?',
     N'O rendimento líquido é R$ 240 - R$ 60 = R$ 180. A rentabilidade líquida é R$ 180 / R$ 2.000 x 100 = 9%. O valor final líquido seria R$ 2.180. Os 12% correspondem à rentabilidade bruta, antes dos descontos considerados nesta simulação.',
     N'12%, porque basta dividir o rendimento bruto pelo capital aplicado.',
     N'3%, porque os descontos representam R$ 60 sobre R$ 2.000.',
     N'9%, pois o rendimento líquido é R$ 180 sobre o capital inicial de R$ 2.000.',
     N'109%, porque o capital devolvido deve ser contado como se fosse rendimento.', 3),
    (10,
     N'Qual afirmação distingue corretamente PGBL e VGBL nos primeiros conceitos de previdência e planejamento de renda futura?',
     N'O PGBL é um plano de previdência complementar aberta. O VGBL é classificado como seguro de pessoas com cobertura por sobrevivência. Ambos têm condições contratuais, custos e características tributárias que precisam ser avaliados. A classificação do produto não garante rentabilidade nem dispensa a análise de sua adequação ao objetivo.',
     N'PGBL e VGBL são ações que representam participação no capital de uma companhia.',
     N'Ambos garantem o mesmo saldo final, independentemente dos custos e do resultado dos investimentos.',
     N'PGBL e VGBL são contas correntes com resgate irrestrito e cobertura do FGC.',
     N'O PGBL é um plano de previdência complementar aberta, enquanto o VGBL é um seguro de pessoas com cobertura por sobrevivência.', 4);

    -- Não sobrescreve outras perguntas que eventualmente já ocupem essas ordens.
    IF EXISTS (
        SELECT 1 FROM dbo.QuestoesQuiz q
        INNER JOIN @Novas n ON n.Ordem = q.Ordem
        WHERE q.QuizId = @QuizId
          AND (q.Enunciado <> n.Enunciado OR q.Explicacao <> n.Explicacao)
    )
        THROW 50005, N'Uma ordem de 6 a 10 já está ocupada por outra questão. Nenhuma alteração foi aplicada.', 1;

    -- Ao reaplicar, exige também que as alternativas existentes correspondam ao cadastro.
    IF EXISTS (
        SELECT 1 FROM dbo.QuestoesQuiz q
        INNER JOIN @Novas n ON n.Ordem = q.Ordem
        CROSS APPLY (VALUES (1, n.A), (2, n.B), (3, n.C), (4, n.D)) esperado(Ordem, Texto)
        WHERE q.QuizId = @QuizId
          AND NOT EXISTS (
              SELECT 1 FROM dbo.AlternativasQuiz a
              WHERE a.QuestaoId = q.Id
                AND a.Ordem = esperado.Ordem
                AND a.Texto = esperado.Texto
                AND a.Correta = CASE WHEN esperado.Ordem = n.Correta THEN 1 ELSE 0 END
          )
    )
        THROW 50006, N'As alternativas de uma questão existente são diferentes das previstas. Nenhuma alteração foi aplicada.', 1;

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
        THROW 50007, N'O quiz deve terminar com exatamente dez questões.', 1;

    IF EXISTS (
        SELECT q.Id FROM dbo.QuestoesQuiz q
        LEFT JOIN dbo.AlternativasQuiz a ON a.QuestaoId = q.Id
        WHERE q.QuizId = @QuizId
        GROUP BY q.Id
        HAVING COUNT(a.Id) <> 4 OR SUM(CASE WHEN a.Correta = 1 THEN 1 ELSE 0 END) <> 1
    )
        THROW 50008, N'Cada questão deve ter quatro alternativas e uma única resposta correta.', 1;

    COMMIT TRANSACTION;
    SELECT @QuizId AS QuizId, 10 AS TotalQuestoes;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
