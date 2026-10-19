namespace FinPath.Api.Contracts;

public record RespostaQuizRequest(
    int QuestaoId,
    int AlternativaId
);

public record QuizRequest(
    List<RespostaQuizRequest>? Respostas
);