using System.ComponentModel.DataAnnotations;

namespace FinPath.Api.Contracts;

public record CadastroRequest(
    [property: Required, StringLength(150)] string Nome,
    [property: Required, EmailAddress, StringLength(254)] string Email,
    [property: Required, MinLength(8)] string Senha
);