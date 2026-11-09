using System.Text;
using System.Text.RegularExpressions;
using FinPath.Api.Contracts;
using HtmlAgilityPack;
using Microsoft.Extensions.Caching.Memory;

namespace FinPath.Api.Services;

public sealed class TutorReferenciasService(HttpClient client, IMemoryCache cache, ILogger<TutorReferenciasService> logger)
{
    // Apenas páginas revisadas; URLs do aluno e redirecionamentos não são aceitos.
    private static readonly HashSet<string> Permitidas = new(StringComparer.Ordinal)
    {
        "https://www.gov.br/investidor/pt-br/investir/tipos-de-investimentos/derivativos",
        "https://www.gov.br/investidor/pt-br/investir/tipos-de-investimentos/derivativos/para-que-servem-os-derivativos",
        "https://www.gov.br/investidor/pt-br/investir/tipos-de-investimentos/titulos-publicos",
        "https://www.gov.br/investidor/pt-br/investir/antes-de-investir/entenda-as-caracteristicas-dos-investimentos",
        "https://www.anbima.com.br/pt_br/autorregular/autorregulacao-e-adesao/definicao-de-autorregulacao.htm",
        "https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/derivative-instrument-market-features"
    };

    public async Task<MaterialReferencias> ConsultarAsync(
        IReadOnlyList<TutorReferenciaResponse> referencias, CancellationToken cancellationToken)
    {
        var resultados = await Task.WhenAll(referencias.Take(5).Select(async referencia =>
        {
            if (referencia.Url is null || !Permitidas.Contains(referencia.Url))
                return new MaterialReferencias("", [referencia with { Status = "Não consultada: sem link público aprovado." }]);
            var chave = "tutor-referencia:" + referencia.Url;
            if (cache.TryGetValue<MaterialReferencias>(chave, out var salvo) && salvo is not null)
                return salvo;
            try
            {
                using var response = await client.GetAsync(referencia.Url,
                    HttpCompletionOption.ResponseHeadersRead, cancellationToken);
                response.EnsureSuccessStatusCode();
                if (response.Content.Headers.ContentType?.MediaType is not ("text/html" or "application/xhtml+xml"))
                    throw new InvalidOperationException("Formato não suportado.");
                await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
                using var buffer = new MemoryStream();
                var bytes = new byte[8192];
                int quantidade;
                while ((quantidade = await stream.ReadAsync(bytes, cancellationToken)) > 0)
                {
                    if (buffer.Length + quantidade > 2_000_000)
                        throw new InvalidOperationException("Página muito grande.");
                    buffer.Write(bytes, 0, quantidade);
                }
                var doc = new HtmlDocument();
                doc.LoadHtml(Encoding.UTF8.GetString(buffer.ToArray()));
                HtmlNode? artigo;
                if (new Uri(referencia.Url).Host == "www.gov.br")
                    artigo = doc.DocumentNode.SelectSingleNode("//*[@id='parent-fieldname-text' or @id='page-document']");
                else if (new Uri(referencia.Url).Host == "www.anbima.com.br")
                    artigo = doc.DocumentNode.SelectSingleNode("//article | //*[@id='conteudo'] | //main");
                else
                    artigo = doc.DocumentNode.SelectSingleNode("//main");
                if (artigo is null) throw new InvalidOperationException("Conteúdo não localizado.");
                foreach (var node in artigo.SelectNodes(".//script | .//style | .//nav | .//footer | .//form") ?? Enumerable.Empty<HtmlNode>())
                    node.Remove();
                var paragrafos = (artigo.SelectNodes(".//p | .//li[not(ancestor::li)]") ?? Enumerable.Empty<HtmlNode>())
                    .Select(node => Regex.Replace(HtmlEntity.DeEntitize(node.InnerText), @"\s+", " ").Trim())
                    .Where(texto => texto.Length is > 80 and < 2500)
                    .Where(texto => !texto.Contains("Access the Full Reading", StringComparison.OrdinalIgnoreCase))
                    .Distinct().Take(40).ToArray();
                if (paragrafos.Length == 0) throw new InvalidOperationException("Sem texto público.");
                var texto = string.Join("\n\n", paragrafos.Select(p => $"Fonte: {referencia.Titulo}\nURL: {referencia.Url}\n{p}"));
                var resultado = new MaterialReferencias(texto, [referencia with
                {
                    Status = new Uri(referencia.Url).Host == "www.cfainstitute.org"
                        ? "Consultada: somente a parte pública, em inglês." : "Consultada."
                }]);
                cache.Set(chave, resultado, TimeSpan.FromHours(6));
                return resultado;
            }
            catch (Exception ex) when (ex is HttpRequestException or IOException or InvalidOperationException ||
                ex is OperationCanceledException && !cancellationToken.IsCancellationRequested)
            {
                logger.LogWarning("Referência indisponível. Host: {Host}; tipo: {Tipo}; HTTP: {Http}",
                    new Uri(referencia.Url).Host, ex.GetType().Name,
                    ex is HttpRequestException http && http.StatusCode is { } code ? (int)code : 0);
                var falha = new MaterialReferencias("", [referencia with { Status = "Indisponível nesta consulta; não utilizada." }]);
                cache.Set(chave, falha, TimeSpan.FromMinutes(1));
                return falha;
            }
        }));
        return new MaterialReferencias(string.Join("\n\n", resultados.Where(r => r.Conteudo.Length > 0).Select(r => r.Conteudo)),
            resultados.SelectMany(r => r.Referencias).ToArray());
    }
}

public record MaterialReferencias(string Conteudo, IReadOnlyList<TutorReferenciaResponse> Referencias);
