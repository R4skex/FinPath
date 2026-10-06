namespace FinPath.Api.Contracts;

public record RespostaRequest(
    int PerguntaId,
    int AlternativaId
);

public record DiagnosticoRequest(
    List<RespostaRequest>? Respostas
);