using System.Text.Json;
using System.Text.RegularExpressions;

namespace FinPath.Api.Services;

public sealed class AulaCatalogo
{
    private readonly Dictionary<int, AulaArquivo> _arquivos;

    public AulaCatalogo(IWebHostEnvironment environment)
    {
        var frontend = Path.GetFullPath(Path.Combine(
            environment.ContentRootPath, "..", "frontend"));
        var caminho = Path.Combine(frontend, "aulas", "catalogo.json");
        var registros = JsonSerializer.Deserialize<List<AulaArquivo>>(
            File.ReadAllText(caminho),
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
            ?? throw new InvalidOperationException("Catálogo de aulas inválido.");

        foreach (var registro in registros)
        {
            if (registro.Id <= 0 || registro.ModuloId <= 0 ||
                !Regex.IsMatch(registro.Arquivo, @"^/aulas/[a-z0-9/_-]+\.html$"))
                throw new InvalidOperationException("Endereço inválido no catálogo de aulas.");

            var arquivo = Path.Combine(frontend,
                registro.Arquivo.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
            if (!File.Exists(arquivo))
                throw new InvalidOperationException($"Arquivo da aula {registro.Id} não encontrado.");

            if (registro.Material is not null)
            {
                if (!Regex.IsMatch(registro.Material, @"^/aulas/[a-z0-9/_-]+\.json$"))
                    throw new InvalidOperationException("Material inválido no catálogo de aulas.");
                var material = Path.Combine(frontend,
                    registro.Material.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
                if (!File.Exists(material))
                    throw new InvalidOperationException($"Material da aula {registro.Id} não encontrado.");
            }
        }
        _arquivos = registros.ToDictionary(registro => registro.Id);
    }

    public string? ObterPagina(int aulaId, int moduloId) =>
        _arquivos.TryGetValue(aulaId, out var arquivo) && arquivo.ModuloId == moduloId
            ? arquivo.Arquivo : null;

    public string? ObterMaterial(int aulaId, int moduloId) =>
        _arquivos.TryGetValue(aulaId, out var arquivo) && arquivo.ModuloId == moduloId
            ? arquivo.Material : null;

    public sealed record AulaArquivo(int Id, int ModuloId, string Arquivo, string? Material = null);
}
