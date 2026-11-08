namespace FinPath.Api.Contracts;

public record TutorRespostaResponse(int AulaId, string Resposta,
    IReadOnlyList<TutorReferenciaResponse>? Referencias = null,
    IReadOnlyList<TutorTrechoResponse>? Trechos = null);

public record TutorTrechoResponse(int Id, string Texto, string Fonte, string? Url);

public record TutorReferenciaResponse(string Titulo, string? Url, string Status);
