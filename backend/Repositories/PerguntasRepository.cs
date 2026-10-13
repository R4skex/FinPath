using FinPath.Api.Contracts;
using Microsoft.Data.SqlClient;

namespace FinPath.Api.Repositories;

public class PerguntaRepository
{
    private readonly string _connectionString;

    public PerguntaRepository(IConfiguration configuration)
    {
        var connectionString =
            configuration.GetConnectionString("FinPath");

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "A connection string FinPath não foi configurada.");
        }

        _connectionString = connectionString;
    }

    public async Task<List<PerguntaResponse>> ListarAsync(

        CancellationToken cancellationToken)

        
        
    {
        await using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync(cancellationToken);

        await using var command = connection.CreateCommand();

        command.CommandText = """
            SELECT
                p.Id,
                p.Tema,
                p.Enunciado,
                a.Id AS AlternativaId,
                a.Texto
            FROM dbo.Perguntas p
            INNER JOIN dbo.Alternativas a ON a.PerguntaId = p.Id
            WHERE p.Ativa = 1
            ORDER BY p.Ordem, a.Ordem;
            """;

        await using var reader =
            await command.ExecuteReaderAsync(cancellationToken);

        var perguntas = new List<PerguntaResponse>();
        var perguntasPorId = new Dictionary<int, PerguntaResponse>();

        while (await reader.ReadAsync(cancellationToken))
        {
            var perguntaId = reader.GetInt32(0);

            if (!perguntasPorId.TryGetValue(perguntaId, out var pergunta))
            {
                pergunta = new PerguntaResponse(
                    perguntaId,
                    reader.GetString(1),
                    reader.GetString(2),
                    new List<AlternativaResponse>()
                );

                perguntasPorId.Add(perguntaId, pergunta);
                perguntas.Add(pergunta);
            }

            pergunta.Alternativas.Add(new AlternativaResponse(
                reader.GetInt32(3),
                reader.GetString(4)
            ));
        }

        return perguntas;
    }

    public async Task<DiagnosticoResponse> CorrigirAsync(
    List<RespostaRequest> respostas,
    CancellationToken cancellationToken)
{
    await using var connection = new SqlConnection(_connectionString);
    await connection.OpenAsync(cancellationToken);

    await using var command = connection.CreateCommand();

    command.CommandText = """
        SELECT
            p.Id,
            p.Tema,
            p.Bloco,
            a.Id,
            a.Correta
        FROM dbo.Perguntas p
        LEFT JOIN dbo.Alternativas a ON a.PerguntaId = p.Id
        WHERE p.Ativa = 1
        ORDER BY p.Ordem, a.Ordem;
        """;

    await using var reader =
        await command.ExecuteReaderAsync(cancellationToken);

    var perguntas = new Dictionary<
        int,
        (
            string Tema,
            string Bloco,
            Dictionary<int, bool> Alternativas
        )>();

    while (await reader.ReadAsync(cancellationToken))
    {
        var perguntaId = reader.GetInt32(0);

        if (!perguntas.ContainsKey(perguntaId))
        {
            perguntas.Add(
                perguntaId,
                (
                    reader.GetString(1),
                    reader.GetString(2),
                    new Dictionary<int, bool>()
                ));
        }

        if (!reader.IsDBNull(3))
        {
            perguntas[perguntaId].Alternativas.Add(
                reader.GetInt32(3),
                reader.GetBoolean(4));
        }
    }

    var blocos = new[]
    {
        "Fundamentos",
        "Intermediário",
        "Avançado"
    };

    if (perguntas.Count != 15 ||
        blocos.Any(bloco =>
            perguntas.Values.Count(p => p.Bloco == bloco) != 5) ||
        perguntas.Values.Any(p =>
            p.Alternativas.Count != 4 ||
            p.Alternativas.Values.Count(correta => correta) != 1))
    {
        throw new InvalidOperationException(
            "O diagnóstico deve conter cinco perguntas por bloco, " +
            "cada uma com quatro alternativas e uma correta.");
    }

    if (respostas.Count != perguntas.Count ||
        respostas.Select(r => r.PerguntaId).Distinct().Count()
            != perguntas.Count)
    {
        throw new ArgumentException(
            "Envie exatamente uma resposta para cada pergunta.");
    }

    var acertosPorBloco = blocos.ToDictionary(bloco => bloco, _ => 0);
    var temas = new List<TemaResultado>();
    var acertos = 0;

    foreach (var resposta in respostas)
    {
        if (!perguntas.TryGetValue(resposta.PerguntaId, out var pergunta) ||
            !pergunta.Alternativas.TryGetValue(
                resposta.AlternativaId, out var correta))
        {
            throw new ArgumentException(
                "Uma pergunta ou alternativa enviada é inválida.");
        }

        if (correta)
        {
            acertos++;
            acertosPorBloco[pergunta.Bloco]++;
        }

        // Mantém a ordem das respostas usada por SalvarAsync.
        temas.Add(new TemaResultado(pergunta.Tema, correta));
    }

    var fundamentos = acertosPorBloco["Fundamentos"];
    var intermediario = acertosPorBloco["Intermediário"];
    var avancado = acertosPorBloco["Avançado"];

    string nivel;

    if (fundamentos >= 4 && intermediario >= 4 && avancado >= 3)
    {
        nivel = "Avançado";
    }
    else if (fundamentos >= 4 && intermediario >= 3)
    {
        nivel = "Intermediário";
    }
    else
    {
        nivel = "Iniciante";
    }

    var percentual = (int)Math.Round(
    acertos * 100.0 / perguntas.Count);

    var resultadoBlocos = blocos.Select(bloco =>
        new BlocoResultado(
            bloco,
            acertosPorBloco[bloco],
            perguntas.Values.Count(p => p.Bloco == bloco)
        )
    ).ToList();

    string motivo;

    if (fundamentos < 4)
    {
        motivo =
            $"Você acertou {fundamentos} de 5 em Fundamentos. " +
            "Recomendamos começar pela trilha iniciante para " +
            "fortalecer essa base, mesmo que tenha acertado " +
            "questões dos outros blocos.";
    }
    else if (intermediario < 3)
    {
        motivo =
            $"Você acertou {fundamentos} de 5 em Fundamentos e " +
            $"{intermediario} de 5 no bloco Intermediário. " +
            "Recomendamos a trilha iniciante para revisar os " +
            "conceitos necessários antes de avançar.";
    }
    else if (nivel == "Intermediário")
    {
        motivo =
            $"Você acertou {fundamentos} de 5 em Fundamentos, " +
            $"{intermediario} de 5 no Intermediário e " +
            $"{avancado} de 5 no Avançado. " +
            "A trilha intermediária é o próximo passo. " +
            "Para a recomendação avançada, são necessários pelo " +
            "menos 4, 4 e 3 acertos nesses blocos, respectivamente.";
    }
    else
    {
        motivo =
            $"Você acertou {fundamentos} de 5 em Fundamentos, " +
            $"{intermediario} de 5 no Intermediário e " +
            $"{avancado} de 5 no Avançado. " +
            "Seu desempenho atingiu os critérios da trilha avançada. " +
            "Revise também os assuntos em que houve erros.";
    }

    return new DiagnosticoResponse(
        acertos,
        perguntas.Count,
        percentual,
        nivel,
        temas,
        resultadoBlocos,
        motivo);
    }
}