namespace FinPath.Api.Contracts;

public record AlternativaQuizResponse(
    int Id,
    string Texto
);

public record QuestaoQuizResponse(
    int Id,
    string Enunciado,
    int Ordem,
    List<AlternativaQuizResponse> Alternativas
);

public record QuizResponse(
    int Id,
    int ModuloId,
    string Titulo,
    int PercentualAprovacao,
    List<QuestaoQuizResponse> Questoes
);