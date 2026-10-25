namespace FinPath.Api.Contracts;

public record ProgressoTrilhaResponse(
    int TrilhaId,
    int TotalAulas,
    int AulasConcluidas,
    int Percentual
);
