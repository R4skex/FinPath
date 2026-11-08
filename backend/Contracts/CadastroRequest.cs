using System.ComponentModel.DataAnnotations;

namespace FinPath.Api.Contracts;

public record CadastroRequest(
    [property: Required, StringLength(150)] string Nome,
    [property: Required(ErrorMessage = "Informe seu e-mail."),
        EmailAddress(ErrorMessage = "Informe um e-mail válido, como nome@dominio.com."),
        RegularExpression(@"[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+",
            ErrorMessage = "Informe um e-mail válido, como nome@dominio.com."),
        StringLength(254, ErrorMessage = "O e-mail deve ter no máximo 254 caracteres.")] string Email,
    [property: Required, MinLength(8)] string Senha
);
