using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using FinPath.Api.Contracts;
using FinPath.Api.Services;
using Microsoft.Extensions.Caching.Memory;
using FinPath.Indexador;

var backend = Path.GetFullPath(args.FirstOrDefault() ?? Path.Combine(Directory.GetCurrentDirectory(), "backend"));
var pasta = Path.Combine(backend, "Knowledge");
var fontes = JsonSerializer.Deserialize<List<FonteImportacao>>(
    await File.ReadAllTextAsync(Path.Combine(pasta, "fontes.json")), TutorBaseConhecimento.JsonOptions)
    ?? throw new InvalidOperationException("Manifesto de fontes inválido.");
if (fontes.Count == 0 || fontes.Select(f => f.Url).Distinct().Count() != fontes.Count)
    throw new InvalidOperationException("Informe fontes sem URLs duplicadas.");

using var http = new HttpClient(new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false })
    { Timeout = TimeSpan.FromSeconds(15) };
http.DefaultRequestHeaders.UserAgent.ParseAdd("FinPath-Tutor/1.0");
using var cache = new MemoryCache(new MemoryCacheOptions());
using var logs = LoggerFactory.Create(logging => logging.AddConsole());
var leitor = new TutorReferenciasService(http, cache, logs.CreateLogger<TutorReferenciasService>());
var documentos = new List<DocumentoTutor>();
foreach (var fonte in fontes)
{
    string[] trechos;
    try
    {
        if (fonte.Formato == "pdf")
        {
            var paginas = await LeitorPdf.LerAsync(http, fonte.Url, fonte.PaginaInicial, fonte.PaginaFinal);
            trechos = paginas.SelectMany(p => Dividir(p.Texto).Select(t => $"[Página {p.Pagina} do PDF] {t}")).Distinct().ToArray();
        }
        else if (fonte.Formato == "html")
        {
            var material = await leitor.ConsultarAsync([new TutorReferenciaResponse(fonte.Titulo, fonte.Url, "Pendente")], default);
            if (material.Conteudo.Length == 0) throw new InvalidOperationException(material.Referencias[0].Status);
            trechos = material.Conteudo.Split("\n\n", StringSplitOptions.RemoveEmptyEntries)
                .Select(p => string.Join('\n', p.Split('\n').Skip(2)))
                .Where(p => p.Length > 0).SelectMany(Dividir).Distinct().ToArray();
        }
        else throw new InvalidOperationException("Formato de fonte não suportado.");
        if (trechos.Length == 0) throw new InvalidOperationException("Nenhum trecho extraído.");
    }
    catch (Exception ex) when (ex is HttpRequestException or OperationCanceledException or InvalidOperationException or IOException)
    {
        Console.Error.WriteLine($"Falha ao importar {fonte.Titulo}: {ex.GetType().Name}.");
        Console.Error.WriteLine("A base anterior foi preservada. Confira o link, o leitor e a conexão antes de repetir.");
        Environment.ExitCode = 1;
        return;
    }
    documentos.Add(new(fonte.Titulo, fonte.Url, fonte.Idioma, DateTimeOffset.UtcNow, trechos));
    Console.WriteLine($"Importado: {fonte.Titulo} — {trechos.Length} trechos.");
}

var resultado = new BaseTutor(1, DateTimeOffset.UtcNow, documentos);
var destino = Path.Combine(pasta, "base.json");
var temporario = destino + ".tmp";
await File.WriteAllTextAsync(temporario, JsonSerializer.Serialize(resultado, TutorBaseConhecimento.JsonOptions), new UTF8Encoding(false));
File.Move(temporario, destino, overwrite: true);
Console.WriteLine($"Base salva: {documentos.Count} documentos, {documentos.Sum(d => d.Trechos.Count)} trechos. Reinicie o backend para carregar a atualização.");

static IEnumerable<string> Dividir(string paragrafo)
{
    // Mantém frases próximas no mesmo bloco; parágrafos extensos não ultrapassam 160 palavras.
    var bloco = new StringBuilder();
    var quantidade = 0;
    foreach (var frase in Regex.Split(paragrafo, @"(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])"))
    {
        var palavras = Regex.Matches(frase, @"\S+").Select(m => m.Value).ToArray();
        if (quantidade + palavras.Length > 160 && bloco.Length > 0)
        {
            yield return bloco.ToString().Trim();
            bloco.Clear(); quantidade = 0;
        }
        foreach (var grupo in palavras.Chunk(160))
        {
            if (quantidade + grupo.Length > 160 && bloco.Length > 0)
            {
                yield return bloco.ToString().Trim();
                bloco.Clear(); quantidade = 0;
            }
            bloco.AppendJoin(' ', grupo).Append(' ');
            quantidade += grupo.Length;
        }
    }
    if (bloco.Length > 0) yield return bloco.ToString().Trim();
}

record FonteImportacao(string Titulo, string Url, string Idioma,
    string Formato = "html", int PaginaInicial = 1, int? PaginaFinal = null);
