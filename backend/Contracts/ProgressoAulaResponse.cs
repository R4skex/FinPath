namespace FinPath.Api.Contracts;

public record ProgressoAulaResponse(
    int AulaId,
    bool Concluida,
    DateTime? ConcluidoEm
);