namespace FinPath.Api.Contracts;

public record AlternativaResponse(
    int Id,
    string Texto
);

public record PerguntaResponse(
    int Id,
    string Tema,
    string Enunciado,
    List<AlternativaResponse> Alternativas
);