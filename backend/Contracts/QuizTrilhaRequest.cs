namespace FinPath.Api.Contracts;

public record RespostaQuizTrilhaRequest(
    int QuestaoTentativaId,
    int AlternativaTentativaId
);

public record QuizTrilhaRequest(
    List<RespostaQuizTrilhaRequest>? Respostas
);