using Microsoft.Data.SqlClient;
using FinPath.Api.Repositories;
using System.ComponentModel.DataAnnotations;
using FinPath.Api.Contracts;
using Microsoft.AspNetCore.Identity;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddScoped<UsuarioRepository>();
builder.Services.AddScoped<IPasswordHasher<Usuario>, PasswordHasher<Usuario>>();
builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "FinPath.Session";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Strict;

        options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;

        options.ExpireTimeSpan = TimeSpan.FromHours(2);
        options.SlidingExpiration = true;

        // A API retorna códigos HTTP em vez de redirecionar.
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = 401;
            return Task.CompletedTask;
        };

        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = 403;
            return Task.CompletedTask;
        };
    });

builder.Services.AddAuthorization();
var app = builder.Build();
var frontendPath = Path.GetFullPath(
    Path.Combine(app.Environment.ContentRootPath, "..", "frontend"));

var frontendProvider = new PhysicalFileProvider(frontendPath);

app.UseDefaultFiles(new DefaultFilesOptions
{
    FileProvider = frontendProvider
});

app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = frontendProvider
});
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));

// The database check is available locally during development only.
if (app.Environment.IsDevelopment())
{
    app.MapGet("/api/health/database", async (IConfiguration configuration,
        ILogger<Program> logger, CancellationToken cancellationToken) =>
    {
        var connectionString = configuration.GetConnectionString("FinPath");
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            return Results.Problem(
                title: "Configure ConnectionStrings:FinPath antes de testar o banco.",
                statusCode: StatusCodes.Status503ServiceUnavailable);
        }

        try
        {
            await using var connection = new SqlConnection(connectionString);
            await connection.OpenAsync(cancellationToken);
            await using var command = connection.CreateCommand();
            command.CommandText = "SELECT 1";
            command.CommandTimeout = 5;
            await command.ExecuteScalarAsync(cancellationToken);
            return Results.Ok(new { status = "ok", database = "SQL Server" });
        }
        catch (Exception exception) when (exception is SqlException or ArgumentException or InvalidOperationException)
        {
            // Do not return or log credentials from the connection string.
            logger.LogWarning("Falha na conexão com SQL Server. Tipo: {ErrorType}",
                exception.GetType().Name);
            return Results.Problem(
                title: "Não foi possível conectar ao SQL Server. Confira servidor, banco e autenticação.",
                statusCode: StatusCodes.Status503ServiceUnavailable);
        }
    });
}

app.MapPost("/api/auth/cadastro", async (
    CadastroRequest request,
    UsuarioRepository repository,
    IPasswordHasher<Usuario> passwordHasher) =>
{
    // Valida os atributos definidos em CadastroRequest.
    var validationResults = new List<ValidationResult>();

    if (!Validator.TryValidateObject(
        request,
        new ValidationContext(request),
        validationResults,
        validateAllProperties: true))
    {
        var errors = validationResults
            .SelectMany(result => result.MemberNames.Select(member => new
            {
                Member = member,
                Message = result.ErrorMessage ?? "Campo inválido."
            }))
            .GroupBy(error => error.Member)
            .ToDictionary(
                group => group.Key,
                group => group.Select(error => error.Message).ToArray());

        return Results.ValidationProblem(errors);
    }

    var nome = request.Nome.Trim();
    var email = request.Email.Trim().ToLowerInvariant();

    if (await repository.BuscarPorEmailAsync(email) is not null)
    {
        return Results.Conflict(new
        {
            mensagem = "Este e-mail já está cadastrado."
        });
    }

    var usuario = new Usuario(0, nome, email, "");

    var senhaHash = passwordHasher.HashPassword(usuario, request.Senha);

    try
    {
        var id = await repository.CriarAsync(nome, email, senhaHash);

        return Results.Json(
            new { id, nome, email },
            statusCode: StatusCodes.Status201Created);
    }
    catch (SqlException exception)
        when (exception.Number is 2601 or 2627)
    {
        // Trata também cadastros simultâneos com o mesmo e-mail.
        return Results.Conflict(new
        {
            mensagem = "Este e-mail já está cadastrado."
        });
    }
});

app.MapPost("/api/auth/login", async (
    LoginRequest request,
    UsuarioRepository repository,
    IPasswordHasher<Usuario> passwordHasher,
    HttpContext context) =>
{
    var validationResults = new List<ValidationResult>();

    if (!Validator.TryValidateObject(
        request,
        new ValidationContext(request),
        validationResults,
        validateAllProperties: true))
    {
        return Results.BadRequest(new
        {
            mensagem = "Informe um e-mail válido e a senha."
        });
    }

    var email = request.Email.Trim().ToLowerInvariant();
    var usuario = await repository.BuscarPorEmailAsync(email);

    if (usuario is null)
    {
        return Results.Json(
            new { mensagem = "E-mail ou senha inválidos." },
            statusCode: 401);
    }

    var resultado = passwordHasher.VerifyHashedPassword(
        usuario,
        usuario.SenhaHash,
        request.Senha);

    if (resultado == PasswordVerificationResult.Failed)
    {
        return Results.Json(
            new { mensagem = "E-mail ou senha inválidos." },
            statusCode: 401);
    }

    var claims = new[]
    {
        new Claim(ClaimTypes.NameIdentifier, usuario.Id.ToString()),
        new Claim(ClaimTypes.Name, usuario.Nome),
        new Claim(ClaimTypes.Email, usuario.Email)
    };

    var identity = new ClaimsIdentity(
        claims,
        CookieAuthenticationDefaults.AuthenticationScheme);

    await context.SignInAsync(
        CookieAuthenticationDefaults.AuthenticationScheme,
        new ClaimsPrincipal(identity),
        new AuthenticationProperties
        {
            IsPersistent = false
        });

    return Results.Ok(new
    {
        usuario.Id,
        usuario.Nome,
        usuario.Email
    });
});

app.MapGet("/api/auth/me", (HttpContext context) =>
{
    return Results.Ok(new
    {
        id = context.User.FindFirstValue(ClaimTypes.NameIdentifier),
        nome = context.User.FindFirstValue(ClaimTypes.Name),
        email = context.User.FindFirstValue(ClaimTypes.Email)
    });
}).RequireAuthorization();

app.Run();
