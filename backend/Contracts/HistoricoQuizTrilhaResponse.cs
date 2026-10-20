namespace FinPath.Api.Contracts;

public record HistoricoQuizTrilhaResponse(
    int TentativaId,
    int TrilhaId,
    string TrilhaTitulo,
    string QuizTitulo,
    int Acertos,
    int TotalQuestoes,
    decimal Percentual,
    int PercentualAprovacao,
    bool Aprovado,
    DateTime ConcluidoEm,
    bool RevisaoDisponivel
);
