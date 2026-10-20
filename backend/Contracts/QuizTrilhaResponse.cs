namespace FinPath.Api.Contracts;

public record AlternativaQuizTrilhaResponse(
    int Id,
    string Texto
);

public record QuestaoQuizTrilhaResponse(
    int Id,
    string ModuloTitulo,
    string Enunciado,
    int Ordem,
    List<AlternativaQuizTrilhaResponse> Alternativas
);

public record QuizTrilhaResponse(
    int TentativaId,
    int QuizTrilhaId,
    int TrilhaId,
    string Titulo,
    int PercentualAprovacao,
    DateTime CriadoEm,
    List<QuestaoQuizTrilhaResponse> Questoes
);