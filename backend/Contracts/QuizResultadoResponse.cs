namespace FinPath.Api.Contracts;

public record CorrecaoQuestaoQuizResponse(
    int QuestaoId,
    bool Correta,
    string Explicacao
);

public record QuizResultadoResponse(
    int TentativaId,
    int QuizId,
    int Acertos,
    int TotalQuestoes,
    decimal Percentual,
    int PercentualAprovacao,
    bool Aprovado,
    List<CorrecaoQuestaoQuizResponse> Questoes
);