-- Complementa o quiz de Crédito e consumo consciente, totalizando dez questões.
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
    WHERE q.ModuloId = 1004
      AND m.Titulo = N'Crédito e consumo consciente'
      AND t.Nivel = N'Iniciante';

    IF @QuizId IS NULL
        THROW 50001, N'O quiz de Crédito e consumo consciente não foi encontrado.', 1;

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
     N'Uma pessoa decide usar R$ 600 em um produto e, por isso, adia um curso que faria com o mesmo dinheiro. O que representa o custo de oportunidade dessa escolha?',
     N'O custo de oportunidade é a alternativa da qual a pessoa abre mão ao escolher outra finalidade para os recursos. Nesse exemplo, é a oportunidade de fazer o curso naquele momento. O conceito ajuda a comparar prioridades e não se confunde com uma tarifa ou um desconto sobre o produto.',
     N'Uma tarifa adicional obrigatória cobrada pelo vendedor.',
     N'A oportunidade de fazer o curso naquele momento, abandonada ao destinar os recursos ao produto.',
     N'O desconto que seria aplicado caso a compra fosse parcelada.',
     N'Um aumento automático da renda provocado pela compra.', 2),
    (7,
     N'Uma fatura de cartão soma R$ 800 e a pessoa paga R$ 500 até o vencimento. Sem outros pagamentos, qual é a interpretação correta sobre o valor que restou?',
     N'R$ 800 - R$ 500 = R$ 300 permanecem em aberto antes de eventuais encargos. Pagar apenas parte da fatura não apaga o saldo restante. Seu tratamento depende do valor pago, da opção realizada, das condições do cartão e das regras aplicáveis, podendo envolver financiamento ou inadimplência.',
     N'Os R$ 300 restantes são um desconto concedido automaticamente pela instituição.',
     N'A fatura está integralmente quitada, pois houve um pagamento antes do vencimento.',
     N'O saldo restante continua sendo R$ 800, mesmo após o pagamento de R$ 500.',
     N'Restam R$ 300 antes de eventuais encargos, e é necessário verificar como esse saldo será tratado.', 4),
    (8,
     N'Qual alternativa distingue corretamente um empréstimo pessoal e um financiamento?',
     N'Em geral, o empréstimo pessoal permite usar os recursos sem uma destinação específica, conforme o contrato. O financiamento está vinculado à aquisição de determinado bem ou serviço. Em ambos os casos, é necessário avaliar o custo, as condições de pagamento e as eventuais garantias.',
     N'O empréstimo pessoal, em geral, permite uso sem destinação específica; o financiamento é vinculado à aquisição de um bem ou serviço.',
     N'O empréstimo pessoal não precisa ser devolvido, enquanto o financiamento gera parcelas.',
     N'Todo financiamento dispensa juros e outros custos por estar ligado à compra de um bem.',
     N'A diferença entre as modalidades depende apenas do nome do aplicativo usado para contratar.', 1),
    (9,
     N'Duas propostas têm o mesmo valor líquido recebido e o mesmo calendário de pagamentos. A proposta A anuncia juros menores, mas tem CET maior que a proposta B. Qual conclusão é adequada?',
     N'O Custo Efetivo Total reúne os encargos e despesas considerados na operação, incluindo juros e outros custos aplicáveis. Por isso, uma taxa de juros menor pode coexistir com CET maior. Com valor líquido e calendário equivalentes, compare o CET e o demonstrativo dos custos, além da capacidade de cumprir os pagamentos.',
     N'A proposta A necessariamente tem menor custo, pois somente a taxa de juros importa.',
     N'O CET deve ser ignorado quando a taxa de juros anunciada é menor.',
     N'Outras despesas podem elevar o CET da proposta A; é necessário comparar o custo completo das operações.',
     N'O CET informa apenas o total emprestado em reais, sem considerar encargos ou datas.', 3),
    (10,
     N'Uma pessoa recebe R$ 3.200 líquidos por mês, tem R$ 2.300 de despesas essenciais e R$ 400 de outros compromissos. Uma renegociação propõe doze parcelas de R$ 550. Mantendo essas condições, qual seria o efeito mensal no orçamento?',
     N'Antes da nova parcela, sobram R$ 3.200 - R$ 2.300 - R$ 400 = R$ 500. A parcela de R$ 550 supera essa sobra em R$ 50, produzindo um déficit mensal de R$ 50 antes de outros gastos e imprevistos. Um eventual desconto sobre a cobrança anterior não torna automaticamente sustentável esse acordo.',
     N'Sobrariam R$ 500 depois de pagar a nova parcela, pois ela não altera o orçamento.',
     N'Haveria déficit de R$ 50 por mês antes de outros gastos e imprevistos.',
     N'Sobrariam R$ 550 mensais para qualquer outra finalidade.',
     N'A proposta seria necessariamente sustentável se anunciasse algum desconto sobre a dívida.', 2);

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
