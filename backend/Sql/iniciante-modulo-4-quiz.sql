-- Complementa o quiz de Sistema Financeiro Nacional: duas questões por aula, dez no total.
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
    WHERE q.ModuloId = 1002
      AND m.Titulo = N'Sistema Financeiro Nacional'
      AND t.Nivel = N'Iniciante';

    IF @QuizId IS NULL
        THROW 50001, N'O quiz de Sistema Financeiro Nacional não foi encontrado.', 1;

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
     N'Uma família tem recursos disponíveis para aplicar, enquanto uma empresa busca financiamento para ampliar sua produção. Como esses participantes são classificados nesse fluxo de recursos?',
     N'Nesse fluxo, a família atua como agente superavitário, pois dispõe de recursos para aplicar. A empresa atua como agente deficitário, pois busca recursos para financiar sua atividade. Essa classificação descreve a posição dos participantes no fluxo; não significa que toda pessoa física seja superavitária ou que toda empresa seja deficitária.',
     N'A família é o agente superavitário e a empresa é o agente deficitário.',
     N'A família é o agente deficitário e a empresa é o agente superavitário.',
     N'Ambas são agentes deficitários, pois participam do sistema financeiro.',
     N'A classificação depende apenas de ser pessoa física ou empresa, independentemente dos recursos disponíveis.', 1),
    (7,
     N'Uma corretora oferece um CDB emitido pelo Banco Alfa. Quem é o emissor responsável pelos pagamentos previstos nesse título?',
     N'O Banco Alfa emitiu o CDB e é responsável pelas obrigações previstas no título. A corretora atua como intermediária na contratação. Oferecer o produto em uma plataforma não transforma automaticamente o intermediário em emissor.',
     N'A corretora, porque todo produto disponível em sua plataforma é emitido por ela.',
     N'O Banco Central, porque supervisiona instituições financeiras.',
     N'O investidor, porque escolheu o CDB na plataforma.',
     N'O Banco Alfa, que emitiu o CDB.', 4),
    (8,
     N'Qual afirmação descreve corretamente a atuação de corretoras e distribuidoras de títulos e valores mobiliários?',
     N'Corretoras e distribuidoras podem atuar na intermediação e na distribuição de produtos e operações, conforme suas autorizações e as regras aplicáveis. Podem oferecer produtos de diferentes emissores, e as atividades disponíveis dependem da autorização e da estrutura de cada instituição.',
     N'Toda corretora pode prestar qualquer serviço bancário, independentemente de autorização.',
     N'Uma distribuidora só pode oferecer produtos que ela mesma emitiu.',
     N'Podem intermediar operações e distribuir produtos de diferentes emissores, conforme as atividades autorizadas.',
     N'Sua função é estabelecer as normas gerais do Sistema Financeiro Nacional.', 3),
    (9,
     N'Qual alternativa distingue corretamente o Sistema Selic da taxa Selic?',
     N'O Sistema Especial de Liquidação e de Custódia (Selic) é uma infraestrutura de registro, custódia e liquidação de operações com títulos públicos federais. A taxa Selic é uma taxa de juros. A coincidência do nome não torna o sistema de custódia uma taxa de juros nem significa que todo investimento renda automaticamente essa taxa.',
     N'O Sistema Selic define o orçamento das famílias, enquanto a taxa Selic identifica uma corretora.',
     N'O Sistema Selic registra, custodia e liquida operações com títulos públicos federais; a taxa Selic é uma taxa de juros.',
     N'A taxa Selic é o local em que ficam guardadas todas as ações negociadas em bolsa.',
     N'Sistema Selic e taxa Selic são dois nomes para a rentabilidade garantida de qualquer investimento.', 2),
    (10,
     N'Uma oferta afirma que o produto tem retorno garantido porque a instituição é supervisionada por uma autoridade pública. Qual é a interpretação adequada?',
     N'A supervisão e as regras de proteção buscam organizar o mercado e a conduta de seus participantes, mas não eliminam os riscos de um investimento nem garantem sua rentabilidade. É preciso verificar a oferta, a instituição e as condições do produto nos canais oficiais. Um logotipo ou uma referência a uma autoridade não comprova, por si só, a regularidade da oferta.',
     N'A supervisão não garante rentabilidade; é necessário verificar a oferta, a instituição e os riscos do produto.',
     N'A supervisão garante o retorno de todo produto oferecido pela instituição.',
     N'A presença do logotipo de uma autoridade dispensa qualquer conferência da oferta.',
     N'A regulação elimina todos os riscos de mercado e de crédito dos investimentos.', 1);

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
