namespace FinPath.Api.Contracts;

public record TemaResultado(
    string Name,
    bool Correct
);

public record DiagnosticoResponse(
    int Score,
    int Total,
    int Percentage,
    string Level,
    List<TemaResultado> Topics
);