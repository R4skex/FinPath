using HtmlAgilityPack;

namespace FinPath.Api.Services;

public sealed class TutorConteudoService
{
    private readonly AulaCatalogo _catalogo;
    private readonly string _frontendPath;

    public TutorConteudoService(
        AulaCatalogo catalogo,
        IWebHostEnvironment environment)
    {
        _catalogo = catalogo;

        _frontendPath = Path.GetFullPath(
            Path.Combine(
                environment.ContentRootPath,
                "..",
                "frontend"));
    }

    public async Task<string?> ObterAsync(
        int aulaId,
        int moduloId,
        CancellationToken cancellationToken = default)
    {
        // Usa apenas endereços registrados no catálogo do servidor.
        var pagina = _catalogo.ObterPagina(aulaId, moduloId);

        if (pagina is null)
        {
            return null;
        }

        var caminho = Path.Combine(
            _frontendPath,
            pagina.TrimStart('/')
                .Replace('/', Path.DirectorySeparatorChar));

        var html = await File.ReadAllTextAsync(
            caminho,
            cancellationToken);

        var documento = new HtmlDocument();
        documento.LoadHtml(html);

        var conteudo = documento.DocumentNode.SelectSingleNode(
            "//*[@data-lesson-content]");

        if (conteudo is null)
        {
            return null;
        }

        // Remove elementos que não fazem parte da explicação.
        var elementos = conteudo.SelectNodes(
            ".//script | .//style | .//button");

        if (elementos is not null)
        {
            foreach (var elemento in elementos)
            {
                elemento.Remove();
            }
        }

        // Preserva espaços entre parágrafos e outros elementos.
        var partes = conteudo.SelectNodes(".//p[not(ancestor::li)] | .//li[not(ancestor::li)] | .//tr");

        if (partes is null)
        {
            return null;
        }

        var texto = string.Join(
            "\n\n",
            partes.Select(parte =>
            {
                var secao = HtmlEntity.DeEntitize(parte.SelectSingleNode("preceding::h2[1]")?.InnerText ?? "").Trim();
                if (secao.StartsWith("Referências")) return "";
                var paragrafo = System.Text.RegularExpressions.Regex.Replace(
                    HtmlEntity.DeEntitize(parte.InnerText), @"\s+", " ").Trim();
                return secao.Length == 0 ? paragrafo : $"Seção: {secao}\n{paragrafo}";
            })
                .Where(parte => !string.IsNullOrWhiteSpace(parte)));

        if (string.IsNullOrWhiteSpace(texto))
        {
            return null;
        }

        // Evita enviar uma aula excessivamente grande por engano.
        if (texto.Length > 60_000)
        {
            throw new InvalidOperationException(
                "O conteúdo da aula excede o limite do tutor.");
        }

        return texto;
    }

    public async Task<IReadOnlyList<FinPath.Api.Contracts.TutorReferenciaResponse>> ObterReferenciasAsync(
        int aulaId, int moduloId, CancellationToken cancellationToken)
    {
        var pagina = _catalogo.ObterPagina(aulaId, moduloId);
        if (pagina is null) return [];
        var caminho = Path.Combine(_frontendPath, pagina.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
        var doc = new HtmlDocument();
        doc.LoadHtml(await File.ReadAllTextAsync(caminho, cancellationToken));
        var itens = doc.DocumentNode.SelectNodes("//*[@data-lesson-content]//h2[contains(., 'Referências')]/following-sibling::ul[1]/li");
        if (itens is null) return [];
        return itens.Select(item => new FinPath.Api.Contracts.TutorReferenciaResponse(
            System.Text.RegularExpressions.Regex.Replace(HtmlEntity.DeEntitize(item.InnerText), @"\s+", " ").Trim(),
            item.SelectSingleNode(".//a[@href]")?.GetAttributeValue("href", ""), "Pendente")).ToArray();
    }
}
