namespace FinPath.Api.Contracts;

public record ModuloResponse(
    int Id,
    string Titulo,
    string Descricao,
    int Ordem
);

public record TrilhaResponse(
    int Id,
    string Nivel,
    string Titulo,
    string Descricao,
    List<ModuloResponse> Modulos
);