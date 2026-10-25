-- Complementa o quiz de Economia para o cotidiano: duas questões por aula, dez no total.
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
    WHERE q.ModuloId = 3
      AND m.Titulo = N'Economia para o cotidiano'
      AND t.Nivel = N'Iniciante';

    IF @QuizId IS NULL
        THROW 50001, N'O quiz de Economia para o cotidiano não foi encontrado.', 1;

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
     N'Qual afirmação descreve corretamente o IPCA e sua relação com o orçamento de uma família?',
     N'O IPCA é calculado pelo IBGE e acompanha a variação dos preços de uma cesta de consumo das famílias, com pesos definidos. Uma família pode observar uma variação diferente em seus gastos, pois sua composição de consumo pode ser diferente da cesta do índice.',
     N'O IPCA acompanha exclusivamente a cotação do dólar.',
     N'O IPCA mede uma cesta de preços, e a variação dos gastos de cada família pode ser diferente do índice.',
     N'O IPCA garante que o preço de cada produto permaneça constante.',
     N'O IPCA informa exatamente a mesma variação de gastos para todas as famílias.', 2),
    (7,
     N'O Copom eleva a meta Selic. Qual interpretação é adequada para seus efeitos sobre crédito e decisões econômicas?',
     N'A Selic influencia outras taxas e as condições de crédito. Uma alta pode encarecer novas operações e levar famílias e empresas a reavaliar consumo e investimentos. Os efeitos dependem do cenário e das condições de cada contrato; não são automáticos nem iguais para todos.',
     N'Todos os contratos de empréstimo passam imediatamente a cobrar exatamente a nova meta Selic.',
     N'Todo investimento passa a garantir rendimento líquido igual à nova meta Selic.',
     N'A decisão estabelece uma cotação fixa do dólar para todas as operações de câmbio.',
     N'A alta pode encarecer novas operações de crédito e influenciar consumo e investimentos, conforme o cenário.', 4),
    (8,
     N'Em um exemplo simplificado, uma pessoa saca R$ 100 de sua conta corrente e guarda o valor em notas. Considerando que o M1 reúne papel-moeda com o público e depósitos à vista, qual é o efeito desse saque, isoladamente?',
     N'O saque reduz os depósitos à vista em R$ 100 e aumenta em R$ 100 o papel-moeda em poder do público. A composição dessas duas parcelas muda, mas sua soma não aumenta apenas pela troca entre depósito e notas.',
     N'A composição muda, mas a soma dessas duas parcelas do M1 permanece igual.',
     N'O M1 aumenta em R$ 100, pois somente o dinheiro em notas entra nessa medida.',
     N'O M1 diminui em R$ 100, pois o dinheiro deixa de existir quando sai da conta.',
     N'O M1 aumenta em R$ 200, pois o depósito e as notas devem ser somados sem ajustar o saldo da conta.', 1),
    (9,
     N'Uma pessoa vai comprar dólares de uma instituição autorizada a operar em câmbio. Ao consultar a taxa de venda da instituição, como deve interpretar o termo venda?',
     N'As taxas de compra e venda são denominadas pela perspectiva da instituição. Quando ela vende dólares ao cliente, utiliza sua taxa de venda. Quando compra dólares do cliente, utiliza sua taxa de compra. O custo da operação também pode incluir tributos e tarifas.',
     N'É a venda de dólares pelo cliente à instituição.',
     N'É uma cotação que inclui obrigatoriamente todos os tributos e tarifas da operação.',
     N'É a venda de dólares pela instituição ao cliente.',
     N'É uma taxa que garante a mesma cotação em todas as instituições e datas.', 3),
    (10,
     N'Uma economia simplificada produz somente dez unidades de um produto por período. O preço unitário passa de R$ 10 para R$ 11 e a quantidade continua igual. O que acontece com o valor nominal dessa produção?',
     N'O valor nominal passa de 10 x R$ 10 = R$ 100 para 10 x R$ 11 = R$ 110, uma alta de 10%. A quantidade produzida continua em dez unidades. Nesse exemplo, o aumento nominal decorre apenas do preço, e não de maior volume de produção.',
     N'A quantidade produzida aumenta 10%, mesmo continuando em dez unidades.',
     N'O valor nominal sobe de R$ 100 para R$ 110, mas a quantidade produzida permanece igual.',
     N'O valor nominal permanece em R$ 100, pois ele não considera mudanças nos preços.',
     N'A alta garante que todas as famílias receberam um aumento de renda de 10%.', 2);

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
