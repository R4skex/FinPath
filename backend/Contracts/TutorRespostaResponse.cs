namespace FinPath.Api.Contracts;

public record TutorRespostaResponse(int AulaId, string Resposta,
    IReadOnlyList<TutorReferenciaResponse>? Referencias = null);

public record TutorReferenciaResponse(string Titulo, string? Url, string Status);
