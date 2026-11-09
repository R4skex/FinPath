using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using FinPath.Api.Contracts;

namespace FinPath.Api.Services;

public sealed class TutorBaseConhecimento
{
    private readonly Entrada[] _entradas;
    private readonly Dictionary<string, DateTimeOffset> _datas;
    private static readonly HashSet<string> Ignorados = new(
        "como para qual quais explique sobre isso essa esse esta este aula simples exemplo exemplos voce pode poderia fazer faco significa necessariamente quero saber seria pelo pela entre uma umas uns que sao tem nao mais menos tambem quando onde seus suas estou preciso".Split(' '));

    public TutorBaseConhecimento(IWebHostEnvironment environment, ILogger<TutorBaseConhecimento> logger)
    {
        var caminho = Path.Combine(environment.ContentRootPath, "Knowledge", "base.json");
        if (!File.Exists(caminho))
        {
            logger.LogWarning("Base compartilhada ausente. Execute o indexador; o tutor usará somente a aula.");
            _entradas = [];
            _datas = new();
            return;
        }
        var baseLocal = JsonSerializer.Deserialize<BaseTutor>(File.ReadAllText(caminho), JsonOptions)
            ?? throw new InvalidOperationException("Base do tutor inválida.");
        if (baseLocal.Versao != 1 || baseLocal.Documentos.Any(d => string.IsNullOrWhiteSpace(d.Titulo) ||
            !Uri.TryCreate(d.Url, UriKind.Absolute, out var uri) || uri.Scheme != "https" ||
            d.Trechos.Any(t => string.IsNullOrWhiteSpace(t) || t.Length > 6000)))
            throw new InvalidOperationException("Formato da base do tutor inválido.");
        _datas = baseLocal.Documentos.GroupBy(d => d.Url).ToDictionary(g => g.Key, g => g.First().ColetadoEm);
        _entradas = baseLocal.Documentos.SelectMany(d => d.Trechos.Select(t => Criar(t, d.Titulo, d.Url))).ToArray();
        logger.LogInformation("Base do tutor carregada: {Documentos} documentos, {Trechos} trechos.", baseLocal.Documentos.Count, _entradas.Length);
    }

    public IReadOnlyList<TutorTrechoResponse> Buscar(string pergunta, string conteudoAula)
    {
        var termos = Termos(pergunta).Distinct().ToArray();
        var pedeDefinicao = Regex.IsMatch(Normalizar(pergunta), @"\bo que\b|\bdefin|\bsignifica\b");
        if (termos.Length == 0) return [];
        var locais = conteudoAula.Split("\n\n", StringSplitOptions.RemoveEmptyEntries)
            .Where(t => !t.StartsWith("Nível:")).Select(t =>
            {
                var partes = t.Split('\n', 2);
                return partes.Length == 2 && partes[0].StartsWith("Seção:")
                    ? Criar(partes[1], "Material desta aula — " + partes[0][6..].Trim(), null)
                    : Criar(t, "Material desta aula", null);
            }).ToArray();
        var entradas = _entradas.Concat(locais).ToArray();
        if (entradas.Length == 0) return [];
        var media = Math.Max(1, entradas.Average(e => e.Tamanho));
        var idf = termos.ToDictionary(t => t, t => Math.Log(1 +
            (entradas.Length - entradas.Count(e => e.Frequencias.ContainsKey(t)) + .5) /
            (entradas.Count(e => e.Frequencias.ContainsKey(t)) + .5)));
        double Pontuar(Entrada e) => termos.Sum(t =>
        {
            var tf = e.Frequencias.GetValueOrDefault(t);
            return tf == 0 ? 0 : idf[t] * tf * 2.2 / (tf + 1.2 * (.25 + .75 * e.Tamanho / media));
        }) + (pedeDefinicao && termos.All(t => Termos(e.Texto).Contains(t)) &&
            Regex.IsMatch(Normalizar(e.Texto), @"\bdiz-se\b|\be (?:um|uma|de|o|a)\b|\bsao\b|\bis (?:a|an)\b") ? 20 : 0);
        var ordenadas = entradas.Select(e => new { Entrada = e, Nota = Pontuar(e) })
            .Where(e => e.Nota > 0).OrderByDescending(e => e.Nota).ToArray();
        var resultado = new List<TutorTrechoResponse>();
        var porFonte = new Dictionary<string, int>();
        var textos = new HashSet<string>();
        var caracteres = 0;
        foreach (var item in ordenadas)
        {
            var e = item.Entrada;
            var chave = e.Url ?? "aula";
            if (porFonte.GetValueOrDefault(chave) >= 2 || !textos.Add(e.Texto)) continue;
            var texto = Limitar(e.Texto, 1000);
            if (caracteres + texto.Length > 4200) continue;
            resultado.Add(new(resultado.Count + 1, texto, e.Fonte, e.Url));
            porFonte[chave] = porFonte.GetValueOrDefault(chave) + 1;
            caracteres += texto.Length;
            if (resultado.Count == 5) break;
        }
        return resultado;
    }

    public IReadOnlyList<TutorReferenciaResponse> ReferenciasUsadas(IReadOnlyList<TutorTrechoResponse> trechos) =>
        trechos.Where(t => t.Url is not null).DistinctBy(t => t.Url).Select(t => new TutorReferenciaResponse(
            t.Fonte, t.Url, _datas.TryGetValue(t.Url!, out var data)
                ? $"Consultada na base local. Conteúdo coletado em {data:dd/MM/yyyy}." : "Consultada na base local.")).ToArray();

    private static Entrada Criar(string texto, string fonte, string? url)
    {
        var termos = Termos(texto + " " + fonte).ToArray();
        return new(texto.Trim(), fonte, url, termos.Length, termos.GroupBy(t => t).ToDictionary(g => g.Key, g => g.Count()));
    }
    private static IEnumerable<string> Termos(string texto) => Regex.Matches(Normalizar(texto), @"[a-z]{3,}")
        .Select(m => m.Value).Where(t => !Ignorados.Contains(t))
        .Select(t => t.Length > 4 ? t.EndsWith("oes") ? t[..^3] + "ao" : t.TrimEnd('s') : t);
    private static string Normalizar(string texto) => new(texto.ToLowerInvariant().Normalize(NormalizationForm.FormD)
        .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark).ToArray());
    private static string Limitar(string texto, int limite)
    {
        if (texto.Length <= limite) return texto;
        var corte = texto.LastIndexOf(' ', limite);
        return texto[..(corte > 0 ? corte : limite)] + " […]";
    }
    public static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true, PropertyNamingPolicy = JsonNamingPolicy.CamelCase, WriteIndented = true };
    private record Entrada(string Texto, string Fonte, string? Url, int Tamanho, Dictionary<string, int> Frequencias);
}

public record BaseTutor(int Versao, DateTimeOffset AtualizadoEm, IReadOnlyList<DocumentoTutor> Documentos);
public record DocumentoTutor(string Titulo, string Url, string Idioma, DateTimeOffset ColetadoEm, IReadOnlyList<string> Trechos);
