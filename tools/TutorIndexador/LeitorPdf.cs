using System.Text.RegularExpressions;
using UglyToad.PdfPig;
using UglyToad.PdfPig.DocumentLayoutAnalysis.TextExtractor;

namespace FinPath.Indexador;

public static class LeitorPdf
{
    private static readonly HashSet<string> Permitidas = new(StringComparer.Ordinal)
    {
        "https://www.bcb.gov.br/content/cidadaniafinanceira/documentos_cidadania/Cuidando_do_seu_dinheiro_Gestao_de_Financas_Pessoais/caderno_cidadania_financeira.pdf",
        "https://www.bcb.gov.br/content/cidadaniafinanceira/documentos_cidadania/Informacoes_gerais/glossario_cidadania_financeira.pdf",
        "https://www.anbima.com.br/data/files/2C/72/06/03/442085106351AF7569A80AC2/NovaClassificacaoDeFundos-Perguntas-e-Respostas_1_.pdf"
    };

    public static async Task<IReadOnlyList<(int Pagina, string Texto)>> LerAsync(
        HttpClient client, string url, int paginaInicial, int? paginaFinal)
    {
        if (!Permitidas.Contains(url)) throw new InvalidOperationException("PDF não aprovado.");
        using var limite = new CancellationTokenSource(TimeSpan.FromSeconds(60));
        using var response = await client.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, limite.Token);
        response.EnsureSuccessStatusCode();
        var tipo = response.Content.Headers.ContentType?.MediaType;
        if (tipo is not ("application/pdf" or "application/octet-stream"))
            throw new InvalidOperationException("O endereço não retornou um PDF.");
        await using var stream = await response.Content.ReadAsStreamAsync(limite.Token);
        using var buffer = new MemoryStream();
        var bytes = new byte[8192];
        int lidos;
        while ((lidos = await stream.ReadAsync(bytes, limite.Token)) > 0)
        {
            if (buffer.Length + lidos > 20_000_000) throw new InvalidOperationException("PDF excede 20 MB.");
            buffer.Write(bytes, 0, lidos);
        }
        var dados = buffer.ToArray();
        if (dados.Length < 5 || System.Text.Encoding.ASCII.GetString(dados, 0, 5) != "%PDF-")
            throw new InvalidOperationException("Assinatura PDF inválida.");
        using var pdf = PdfDocument.Open(dados);
        var fim = paginaFinal ?? pdf.NumberOfPages;
        if (pdf.NumberOfPages > 250 || paginaInicial < 1 || fim > pdf.NumberOfPages || fim < paginaInicial)
            throw new InvalidOperationException("Intervalo de páginas inválido.");
        var resultado = new List<(int, string)>();
        for (var numero = paginaInicial; numero <= fim; numero++)
        {
            var texto = ContentOrderTextExtractor.GetText(pdf.GetPage(numero));
            // Une palavras hifenizadas na quebra de linha e retira números de rodapé isolados.
            texto = Regex.Replace(texto, @"(?<=\p{L})-\s*\r?\n\s*(?=\p{Ll})", "");
            var linhas = texto.Split('\n').Select(l => l.Trim())
                .Where(l => l.Length > 0 && !Regex.IsMatch(l, @"^\d{1,3}$"));
            texto = Regex.Replace(string.Join(' ', linhas), @"\s+", " ").Trim();
            // Índices pontilhados e páginas sem texto não são evidências úteis.
            if (texto.Length > 100 && !texto.Contains(".....", StringComparison.Ordinal))
                resultado.Add((numero, texto));
        }
        if (resultado.Count == 0) throw new InvalidOperationException("PDF sem texto extraível; OCR não está habilitado.");
        return resultado;
    }
}
