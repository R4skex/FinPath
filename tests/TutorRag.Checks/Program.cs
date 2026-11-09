using System.Diagnostics;
using System.Net;
using System.Text;
using System.Text.Json;
using FinPath.Api.Services;
using Microsoft.Extensions.Options;

var backend = Path.GetFullPath(args.FirstOrDefault(a => a != "--real") ?? "backend");
var builder = WebApplication.CreateBuilder(new WebApplicationOptions { ContentRootPath = backend });
using var logs = LoggerFactory.Create(logging => logging.AddConsole());
var busca = new TutorBaseConhecimento(builder.Environment, logs.CreateLogger<TutorBaseConhecimento>());
var conteudos = new TutorConteudoService(new AulaCatalogo(builder.Environment), builder.Environment);
var aula = await conteudos.ObterAsync(151, 1013) ?? throw new Exception("Aula não encontrada");

var inicio = Stopwatch.StartNew();
var renda = busca.Buscar("O que é renda fixa?", aula);
Exigir(renda.Any(t => t.Url?.Contains("caracteristicas-dos-investimentos") == true), "Busca fora do tema da aula");
Exigir(renda.Any(t => t.Texto.Contains("conhecida no momento")), "Definição de renda fixa recuperada");
var titulo = busca.Buscar("O que são títulos públicos?", aula);
Exigir(titulo.Any(t => t.Url?.EndsWith("titulos-publicos") == true), "Normalização de acentos e plurais");
Exigir(busca.Buscar("Como faço um bolo de chocolate?", aula).Count == 0, "Pergunta fora do material");
Exigir(busca.Buscar("O que é isso?", aula).Count == 0, "Pergunta sem termos úteis");
var cet = busca.Buscar("O que é Custo Efetivo Total CET?", aula);
Exigir(cet.Any(t => t.Url?.Contains("bcb.gov.br") == true && t.Texto.Contains("Página")), "PDF do Banco Central com página");
var duration = busca.Buscar("O que é duration na classificação ANBIMA de fundos?", aula);
Exigir(duration.Any(t => t.Url?.Contains("NovaClassificacaoDeFundos") == true && t.Texto.Contains("Página")), "PDF ANBIMA com página");
var autorregulacao = busca.Buscar("O que é autorregulação?", aula);
Exigir(autorregulacao.Any(t => t.Url?.Contains("definicao-de-autorregulacao") == true), "Página pública ANBIMA");
foreach (var item in cet.Concat(duration).Concat(autorregulacao).Where(t => t.Url?.Contains("bcb.gov.br") == true || t.Url?.Contains("anbima.com.br") == true))
    Console.WriteLine($"Nova fonte: {item.Fonte}: {item.Texto[..Math.Min(220, item.Texto.Length)]}");
foreach (var resultado in new[] { renda, titulo, busca.Buscar("O que é um derivativo financeiro?", aula) })
{
    Exigir(resultado.Count <= 5 && resultado.Sum(t => t.Texto.Length) <= 4220, "Orçamento de contexto");
    Exigir(resultado.Select(t => t.Id).Distinct().Count() == resultado.Count, "IDs únicos");
    Exigir(resultado.GroupBy(t => t.Url ?? "aula").All(g => g.Count() <= 2), "Diversidade de fontes");
    Exigir(busca.ReferenciasUsadas(resultado).All(r => r.Url is not null && resultado.Any(t => t.Url == r.Url)), "Rastreabilidade");
}
Console.WriteLine($"Busca validada em {inicio.Elapsed.TotalMilliseconds:F1} ms (várias consultas).");
foreach (var item in renda) Console.WriteLine($"Renda fixa na aula de derivativos -> {item.Fonte}: {item.Texto[..Math.Min(120, item.Texto.Length)]}");

using var fake = new FakeOllama();
using var client = new HttpClient(fake);
var opcoes = Options.Create(new TutorOptions { Habilitado = true });
var tutor = new TutorService(client, opcoes);
var explicado = await tutor.ResponderComTrechosAsync(renda, "O que é renda fixa?");
Exigir(explicado.Trechos.Count == 1 && explicado.Trechos[0].Url == renda[0].Url, "Geração recebe evidência recuperada");
Exigir(fake.Chamadas == 1, "Uma chamada ao modelo local");
await tutor.ResponderComTrechosAsync([], "Como faço um bolo de chocolate?");
Exigir(fake.Chamadas == 1, "Sem evidência não consulta o modelo");
fake.Id = 999;
try { await tutor.ResponderComTrechosAsync(renda, "O que é renda fixa?"); throw new Exception("Aceitou ID inventado"); }
catch (InvalidOperationException) { }
Console.WriteLine("Verificações de recuperação, limites, fontes e integração passaram.");

if (args.Contains("--real"))
{
    using var ollama = new HttpClient { Timeout = TimeSpan.FromSeconds(150) };
    inicio.Restart();
    var real = await new TutorService(ollama, opcoes).ResponderComTrechosAsync(renda, "O que é renda fixa? Explique de forma simples.");
    Console.WriteLine($"Geração real: {inicio.Elapsed.TotalSeconds:F1}s\n{real.Resposta}");
    Console.WriteLine("Apoios: " + string.Join("; ", real.Trechos.Select(t => t.Fonte)));
}

static void Exigir(bool condicao, string caso)
{
    if (!condicao) throw new Exception("Falhou: " + caso);
}
sealed class FakeOllama : HttpMessageHandler
{
    public int Chamadas { get; private set; }
    public int Id { get; set; } = 1;
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        Chamadas++;
        if (request.RequestUri?.AbsoluteUri != "http://localhost:11434/api/chat") throw new Exception("Destino não local");
        using var corpo = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(cancellationToken));
        var contexto = corpo.RootElement.GetProperty("messages")[1].GetProperty("content").GetString()!;
        if (contexto.Contains(@"\u00", StringComparison.Ordinal)) throw new Exception("Contexto com acentos escapados");
        return new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(JsonSerializer.Serialize(new {
            done = true, done_reason = "stop", message = new { content = JsonSerializer.Serialize(new { explicacao = "Explicação de teste com base recuperada.", ids = new[] { Id } }) }
        }), Encoding.UTF8, "application/json") };
    }
}
