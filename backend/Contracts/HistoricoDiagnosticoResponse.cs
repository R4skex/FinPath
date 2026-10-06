namespace FinPath.Api.Contracts;

public record HistoricoDiagnosticoResponse(
    int Id,
    int Acertos,
    int TotalPerguntas,
    int Percentual,
    string Nivel,
    DateTime CriadoEm
);