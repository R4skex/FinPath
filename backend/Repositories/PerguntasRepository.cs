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
            INNER JOIN dbo.Alternativas a
                ON a.PerguntaId = p.Id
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
            SELECT p.Id, p.Tema, a.Id, a.Correta
            FROM dbo.Perguntas p
            LEFT JOIN dbo.Alternativas a ON a.PerguntaId = p.Id
            ORDER BY p.Ordem, a.Ordem;
            """;

        await using var reader =
            await command.ExecuteReaderAsync(cancellationToken);

        var perguntas = new Dictionary<
            int, (string Tema, Dictionary<int, bool> Alternativas)>();

        while (await reader.ReadAsync(cancellationToken))
        {
            var perguntaId = reader.GetInt32(0);

            if (!perguntas.ContainsKey(perguntaId))
            {
                perguntas.Add(perguntaId,
                    (reader.GetString(1), new Dictionary<int, bool>()));
            }

            if (!reader.IsDBNull(2))
            {
                perguntas[perguntaId].Alternativas.Add(
                    reader.GetInt32(2), reader.GetBoolean(3));
            }
        }

        if (perguntas.Count == 0 ||
            perguntas.Values.Any(p =>
                p.Alternativas.Count < 2 ||
                p.Alternativas.Values.Count(correta => correta) != 1))
        {
            throw new InvalidOperationException(
                "O diagnóstico contém perguntas sem configuração válida.");
        }

        if (respostas.Count != perguntas.Count ||
            respostas.Select(r => r.PerguntaId).Distinct().Count()
                != perguntas.Count)
        {
            throw new ArgumentException(
                "Envie exatamente uma resposta para cada pergunta.");
        }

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
                acertos++;

            temas.Add(new TemaResultado(pergunta.Tema, correta));
        }

        var percentual = (int)Math.Round(acertos * 100.0 / perguntas.Count);
        var nivel = percentual <= 40 ? "Iniciante"
            : percentual <= 80 ? "Intermediário" : "Avançado";

        return new DiagnosticoResponse(
            acertos, perguntas.Count, percentual, nivel, temas);
    }
}
