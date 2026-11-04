namespace FinPath.Api.Services;

public sealed record RecomendacaoTrilha(
    string? Nivel, string? Origem, bool PercursoConcluido);

public static class ProgressaoTrilha
{
    public static RecomendacaoTrilha Definir(string? nivelDiagnostico, int maiorNivelAprovado)
    {
        var diagnostico = nivelDiagnostico switch
        {
            "Iniciante" => 1,
            "Intermediário" => 2,
            "Avançado" => 3,
            _ => 0
        };
        var aprovado = Math.Clamp(maiorNivelAprovado, 0, 3);
        var conquistado = aprovado == 0 ? 0 : Math.Min(3, aprovado + 1);
        var nivel = Math.Max(diagnostico, conquistado);
        return new RecomendacaoTrilha(
            nivel switch { 1 => "Iniciante", 2 => "Intermediário", 3 => "Avançado", _ => null },
            nivel == 0 ? null : conquistado >= diagnostico ? "aprovacao" : "diagnostico",
            aprovado == 3);
    }
}
