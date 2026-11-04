using System.ComponentModel.DataAnnotations;

namespace FinPath.Api.Contracts;

public record EditarContaRequest(
    [property: Required(ErrorMessage = "Informe seu nome."),
        StringLength(150, ErrorMessage = "O nome deve ter até 150 caracteres.")]
    string Nome,
    [property: Required(ErrorMessage = "Informe seu e-mail."),
        EmailAddress(ErrorMessage = "Informe um e-mail válido."),
        StringLength(254, ErrorMessage = "O e-mail deve ter até 254 caracteres.")]
    string Email
);
