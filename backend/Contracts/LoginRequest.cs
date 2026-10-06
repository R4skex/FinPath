using System.ComponentModel.DataAnnotations;

namespace FinPath.Api.Contracts;

public record LoginRequest(
    [property: Required, EmailAddress, StringLength(254)] string Email,
    [property: Required] string Senha
);