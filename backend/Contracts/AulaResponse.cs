namespace FinPath.Api.Contracts;

public record AulaResumoResponse(
    int Id,
    int ModuloId,
    string Titulo,
    int Ordem
);

public record AulaResponse(
    int Id,
    int ModuloId,
    string ModuloTitulo,
    string Titulo,
    string Conteudo,
    int Ordem
);