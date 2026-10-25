-- Cadastra apenas os metadados. O conteúdo permanece no HTML do frontend.
-- O ID 31 corresponde à entrada de catalogo.json; os IDs anteriores são preservados.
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
    IF NOT EXISTS (
        SELECT 1 FROM dbo.Modulos m WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN dbo.Trilhas t ON t.Id = m.TrilhaId
        WHERE m.Id = 2 AND m.Titulo = N'Matemática financeira básica' AND t.Nivel = N'Iniciante'
    )
        THROW 50001, N'O módulo de Matemática financeira básica não foi encontrado.', 1;

    IF EXISTS (
        SELECT 1 FROM dbo.Aulas WITH (UPDLOCK, HOLDLOCK)
        WHERE Id = 31 AND (ModuloId <> 2 OR Ordem <> 6 OR Titulo <> N'Introdução aos sistemas SAC e Price')
    ) OR EXISTS (
        SELECT 1 FROM dbo.Aulas WITH (UPDLOCK, HOLDLOCK)
        WHERE ModuloId = 2 AND Ordem = 6 AND Id <> 31
    )
        THROW 50002, N'O ID 31 ou a ordem 6 já pertence a outra aula. Nenhum dado foi alterado.', 1;

    IF NOT EXISTS (SELECT 1 FROM dbo.Aulas WHERE Id = 31)
    BEGIN
        SET IDENTITY_INSERT dbo.Aulas ON;
        INSERT INTO dbo.Aulas (Id, ModuloId, Titulo, Conteudo, Ordem)
        VALUES (31, 2, N'Introdução aos sistemas SAC e Price', N'', 6);
        SET IDENTITY_INSERT dbo.Aulas OFF;
    END;

    UPDATE dbo.Modulos
    SET Descricao = N'Porcentagem, juros simples e compostos, taxas equivalentes, valor presente e futuro, inflação, juros reais e introdução aos sistemas SAC e Price.'
    WHERE Id = 2;

    COMMIT TRANSACTION;
    SELECT Id, ModuloId, Titulo, Ordem FROM dbo.Aulas WHERE Id = 31;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    SET IDENTITY_INSERT dbo.Aulas OFF;
    THROW;
END CATCH;
