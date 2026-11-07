using System.ComponentModel.DataAnnotations;

namespace FinPath.Api.Contracts;

public record TutorPerguntaRequest(
    [property: Range(1, int.MaxValue)] int AulaId,
    [property: Required, StringLength(1000, MinimumLength = 3)] string Pergunta
);
