namespace FinPath.Api.Contracts;

public record AulaResumoResponse(
    int Id,
    int ModuloId,
    string Titulo,
    int Ordem,
    bool Concluida,
    string? PaginaUrl = null
);

public record AulaResponse(
    int Id,
    int ModuloId,
    string ModuloTitulo,
    string Titulo,
    string? PaginaUrl,
    int Ordem,
    int TrilhaId,
    string TrilhaTitulo,
    string Nivel,
    string? MaterialUrl
);
