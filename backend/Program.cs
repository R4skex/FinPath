using Microsoft.Data.SqlClient;
using FinPath.Api.Repositories;
using System.ComponentModel.DataAnnotations;
using FinPath.Api.Contracts;
using Microsoft.AspNetCore.Identity;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.Extensions.FileProviders;
using Microsoft.AspNetCore.Antiforgery;
using FinPath.Api.Services;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<TutorOptions>(
    builder.Configuration.GetSection(TutorOptions.SectionName));

builder.Services.AddHttpClient<TutorService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(150);
});

builder.Services.AddMemoryCache();
builder.Services.AddSingleton<TutorBaseConhecimento>();
builder.Services.AddHttpClient<TutorReferenciasService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(5);
    client.DefaultRequestHeaders.UserAgent.ParseAdd("FinPath-Tutor/1.0");
}).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler
{
    AllowAutoRedirect = false,
    UseCookies = false
});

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

builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-CSRF-TOKEN";
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode =
        StatusCodes.Status429TooManyRequests;

    options.AddPolicy("tutor", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.User.FindFirstValue(
                ClaimTypes.NameIdentifier) ?? "anonimo",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            }));
});

builder.Services.AddScoped<PerguntaRepository>();
builder.Services.AddScoped<DiagnosticoRepository>();
builder.Services.AddScoped<TrilhaRepository>();
builder.Services.AddScoped<AulaRepository>();
builder.Services.AddSingleton<AulaCatalogo>();
builder.Services.AddScoped<ProgressoAulaRepository>();
builder.Services.AddScoped<QuizRepository>();
builder.Services.AddScoped<QuizTrilhaRepository>();
builder.Services.AddScoped<TutorConteudoService>();

var app = builder.Build();
var frontendPath = Path.GetFullPath(
    Path.Combine(app.Environment.ContentRootPath, "..", "frontend"));

var frontendProvider = new PhysicalFileProvider(frontendPath);

app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

// As páginas HTML das aulas continuam exigindo a sessão autenticada.
app.Use(async (context, next) =>
{
    if (context.Request.Path.StartsWithSegments("/aulas") &&
        context.Request.Path.Value?.EndsWith(".html", StringComparison.OrdinalIgnoreCase) == true &&
        context.User.Identity?.IsAuthenticated != true)
    {
        context.Response.Headers.CacheControl = "no-store";
        context.Response.Redirect("/login.html");
        return;
    }
    await next();
});

app.UseDefaultFiles(new DefaultFilesOptions
{
    FileProvider = frontendProvider
});

app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = frontendProvider,
    OnPrepareResponse = context =>
    {
        if (app.Environment.IsDevelopment() ||
            context.Context.Request.Path.StartsWithSegments("/aulas"))
        {
            context.Context.Response.Headers.CacheControl = "no-store";
        }
    }
});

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

app.MapPut("/api/auth/me", async (
    EditarContaRequest request,
    UsuarioRepository repository,
    HttpContext context,
    IAntiforgery antiforgery,
    CancellationToken cancellationToken) =>
{
    if (!int.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var usuarioId))
        return Results.Unauthorized();

    try
    {
        await antiforgery.ValidateRequestAsync(context);
    }
    catch (AntiforgeryValidationException)
    {
        return Results.BadRequest(new { mensagem = "Atualize a página e tente novamente." });
    }

    var dados = new EditarContaRequest(
        request.Nome?.Trim() ?? "",
        request.Email?.Trim().ToLowerInvariant() ?? "");
    var validacoes = new List<ValidationResult>();
    if (!Validator.TryValidateObject(dados, new ValidationContext(dados), validacoes, true))
    {
        return Results.BadRequest(new
        {
            mensagem = string.Join(" ", validacoes.Select(v => v.ErrorMessage))
        });
    }

    try
    {
        var existente = await repository.BuscarPorEmailAsync(dados.Email);
        if (existente is not null && existente.Id != usuarioId)
            return Results.Conflict(new { mensagem = "Este e-mail já está cadastrado em outra conta." });

        if (!await repository.AtualizarAsync(usuarioId, dados.Nome, dados.Email, cancellationToken))
        {
            await context.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return Results.Unauthorized();
        }
    }
    catch (SqlException exception) when (exception.Number is 2601 or 2627)
    {
        return Results.Conflict(new { mensagem = "Este e-mail já está cadastrado em outra conta." });
    }
    catch (SqlException)
    {
        return Results.Problem(title: "Não foi possível salvar seus dados. Tente novamente.", statusCode: 503);
    }

    // Renova os dados da sessão sem mudar sua validade original.
    var autenticacao = await context.AuthenticateAsync(CookieAuthenticationDefaults.AuthenticationScheme);
    var identidade = new ClaimsIdentity(context.User.Claims, CookieAuthenticationDefaults.AuthenticationScheme);
    foreach (var claim in identidade.FindAll(ClaimTypes.Name).Concat(identidade.FindAll(ClaimTypes.Email)).ToList())
        identidade.RemoveClaim(claim);
    identidade.AddClaim(new Claim(ClaimTypes.Name, dados.Nome));
    identidade.AddClaim(new Claim(ClaimTypes.Email, dados.Email));
    await context.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme,
        new ClaimsPrincipal(identidade), autenticacao.Properties);
    context.Response.Headers.CacheControl = "no-store";
    return Results.Ok(new { id = usuarioId, nome = dados.Nome, email = dados.Email });
}).RequireAuthorization();

app.MapGet("/api/auth/csrf", (
    HttpContext context,
    IAntiforgery antiforgery) =>
{
    context.Response.Headers.CacheControl = "no-store";

    var tokens = antiforgery.GetAndStoreTokens(context);

    return Results.Ok(new
    {
        token = tokens.RequestToken
    });
}).RequireAuthorization();

app.MapPost("/api/auth/logout", async (
    HttpContext context,
    IAntiforgery antiforgery) =>
{
    try
    {
        await antiforgery.ValidateRequestAsync(context);
    }
    catch (AntiforgeryValidationException)
    {
        return Results.BadRequest(new
        {
            mensagem = "Requisição inválida. Atualize a página."
        });
    }

    await context.SignOutAsync(
        CookieAuthenticationDefaults.AuthenticationScheme);

    return Results.Ok(new
    {
        mensagem = "Sessão encerrada."
    });
}).RequireAuthorization();

app.MapGet("/api/diagnostico/perguntas", async (
    PerguntaRepository repository,
    CancellationToken cancellationToken) =>
{
    var perguntas = await repository.ListarAsync(cancellationToken);

    return Results.Ok(perguntas);
}).RequireAuthorization();

app.MapPost("/api/diagnostico/corrigir", async (
    DiagnosticoRequest request,
    PerguntaRepository repository,
    DiagnosticoRepository diagnosticoRepository,
    HttpContext context,
    IAntiforgery antiforgery,
    CancellationToken cancellationToken) =>
{
    try
    {
        await antiforgery.ValidateRequestAsync(context);
    }
    catch (AntiforgeryValidationException)
    {
        return Results.BadRequest(new
        {
            mensagem = "Requisição inválida. Atualize a página."
        });
    }

    if (request.Respostas is null ||
        request.Respostas.Count == 0 ||
        request.Respostas.Any(resposta => resposta is null))
    {
        return Results.BadRequest(new
        {
            mensagem = "Envie as respostas do diagnóstico."
        });
    }

    try
    {
        if (!int.TryParse(
        context.User.FindFirstValue(ClaimTypes.NameIdentifier),
        out var usuarioId))
    {
        return Results.Unauthorized();
    }

    var resultado = await repository.CorrigirAsync(
        request.Respostas,
        cancellationToken);

    await diagnosticoRepository.SalvarAsync(
        usuarioId,
        resultado,
        request.Respostas,
        cancellationToken);

    return Results.Ok(resultado);
    }
    catch (ArgumentException exception)
    {
        return Results.BadRequest(new
        {
            mensagem = exception.Message
        });
    }
    catch (InvalidOperationException)
    {
        return Results.Problem(
            title: "O diagnóstico não está disponível no momento.",
            statusCode: 503);
    }
}).RequireAuthorization();

app.MapGet("/api/diagnostico/historico", async (
    DiagnosticoRepository repository,
    HttpContext context,
    CancellationToken cancellationToken) =>
{
    if (!int.TryParse(
        context.User.FindFirstValue(ClaimTypes.NameIdentifier),
        out var usuarioId))
    {
        return Results.Unauthorized();
    }

    context.Response.Headers.CacheControl = "no-store";

    var historico = await repository.ListarPorUsuarioAsync(
        usuarioId,
        cancellationToken);

    return Results.Ok(historico);
}).RequireAuthorization();

app.MapGet("/api/trilhas/recomendada", async (
    TrilhaRepository repository,
    HttpContext context,
    CancellationToken cancellationToken) =>
{
    if (!int.TryParse(
        context.User.FindFirstValue(ClaimTypes.NameIdentifier),
        out var usuarioId))
    {
        return Results.Unauthorized();
    }

    context.Response.Headers.CacheControl = "no-store";

    var trilha = await repository.BuscarRecomendadaAsync(
        usuarioId,
        cancellationToken);

    if (trilha is null)
    {
        return Results.NotFound(new
        {
            mensagem =
                "Nenhuma trilha disponível. Realize um diagnóstico primeiro."
        });
    }

    return Results.Ok(trilha);
}).RequireAuthorization();

app.MapGet("/api/trilhas/{trilhaId:int}", async (
    int trilhaId, TrilhaRepository repository, HttpContext context,
    CancellationToken cancellationToken) =>
{
    if (trilhaId <= 0)
        return Results.BadRequest(new { mensagem = "Informe uma trilha válida." });
    if (!int.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var usuarioId))
        return Results.Unauthorized();

    context.Response.Headers.CacheControl = "no-store";
    var trilha = await repository.BuscarRecomendadaAsync(usuarioId, cancellationToken, trilhaId);
    return trilha is null
        ? Results.NotFound(new { mensagem = "Trilha não encontrada." })
        : Results.Ok(trilha);
}).RequireAuthorization();

app.MapGet("/api/trilhas/{trilhaId:int}/progresso", async (
    int trilhaId, TrilhaRepository repository, HttpContext context,
    CancellationToken cancellationToken) =>
{
    if (trilhaId <= 0)
        return Results.BadRequest(new { mensagem = "Informe uma trilha válida." });
    if (!int.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var usuarioId))
        return Results.Unauthorized();
    context.Response.Headers.CacheControl = "no-store";
    var progresso = await repository.ConsultarProgressoAsync(usuarioId, trilhaId, cancellationToken);
    return progresso is null
        ? Results.NotFound(new { mensagem = "Trilha não encontrada." })
        : Results.Ok(progresso);
}).RequireAuthorization();

app.MapGet("/api/modulos/{moduloId:int}/aulas", async (
    int moduloId,
    AulaRepository repository,
    HttpContext context,
    CancellationToken cancellationToken) =>
{
    if (moduloId <= 0)
    {
        return Results.BadRequest(new
        {
            mensagem = "Informe um módulo válido."
        });
    }

    if (!int.TryParse(
        context.User.FindFirstValue(ClaimTypes.NameIdentifier),
        out var usuarioId))
    {
        return Results.Unauthorized();
    }

    context.Response.Headers.CacheControl = "no-store";

    var aulas = await repository.ListarPorModuloAsync(
        usuarioId,
        moduloId,
        cancellationToken);

    return Results.Ok(aulas);
}).RequireAuthorization();

app.MapGet("/api/aulas/{aulaId:int}", async (
    int aulaId,
    AulaRepository repository,
    CancellationToken cancellationToken) =>
{
    if (aulaId <= 0)
    {
        return Results.BadRequest(new
        {
            mensagem = "Informe uma aula válida."
        });
    }

    var aula = await repository.BuscarPorIdAsync(
        aulaId,
        cancellationToken);

    if (aula is null)
    {
        return Results.NotFound(new
        {
            mensagem = "Aula não encontrada."
        });
    }

    return Results.Ok(aula);
}).RequireAuthorization(); 

app.MapGet("/api/aulas/{aulaId:int}/progresso", async (
    int aulaId,
    ProgressoAulaRepository repository,
    HttpContext context,
    CancellationToken cancellationToken) =>
{
    if (aulaId <= 0)
    {
        return Results.BadRequest(new
        {
            mensagem = "Informe uma aula válida."
        });
    }

    if (!int.TryParse(
        context.User.FindFirstValue(ClaimTypes.NameIdentifier),
        out var usuarioId))
    {
        return Results.Unauthorized();
    }

    context.Response.Headers.CacheControl = "no-store";

    var progresso = await repository.ConsultarAsync(
        usuarioId,
        aulaId,
        cancellationToken);

    if (progresso is null)
    {
        return Results.NotFound(new
        {
            mensagem = "Aula não encontrada."
        });
    }

    return Results.Ok(progresso);
}).RequireAuthorization();

app.MapPost("/api/aulas/{aulaId:int}/concluir", async (
    int aulaId,
    ProgressoAulaRepository repository,
    HttpContext context,
    IAntiforgery antiforgery,
    CancellationToken cancellationToken) =>
{
    if (aulaId <= 0)
    {
        return Results.BadRequest(new
        {
            mensagem = "Informe uma aula válida."
        });
    }

    if (!int.TryParse(
        context.User.FindFirstValue(ClaimTypes.NameIdentifier),
        out var usuarioId))
    {
        return Results.Unauthorized();
    }

    try
    {
        await antiforgery.ValidateRequestAsync(context);
    }
    catch (AntiforgeryValidationException)
    {
        return Results.BadRequest(new
        {
            mensagem = "Requisição inválida. Atualize a página."
        });
    }

    context.Response.Headers.CacheControl = "no-store";

    var progresso = await repository.ConcluirAsync(
        usuarioId,
        aulaId,
        cancellationToken);

    if (progresso is null)
    {
        return Results.NotFound(new
        {
            mensagem = "Aula não encontrada."
        });
    }

    return Results.Ok(progresso);
}).RequireAuthorization();

app.MapGet("/api/modulos/{moduloId:int}/quiz", async (
    int moduloId,
    QuizRepository repository,
    HttpContext context,
    CancellationToken cancellationToken) =>
{
    if (moduloId <= 0)
    {
        return Results.BadRequest(new
        {
            mensagem = "Informe um módulo válido."
        });
    }

    context.Response.Headers.CacheControl = "no-store";

    try
    {
        var quiz = await repository.BuscarPorModuloAsync(
            moduloId,
            cancellationToken);

        if (quiz is null)
        {
            return Results.NotFound(new
            {
                mensagem = "Este módulo ainda não possui quiz."
            });
        }

        return Results.Ok(quiz);
    }
    catch (InvalidOperationException)
    {
        return Results.Problem(
            title: "O quiz está indisponível no momento.",
            statusCode: 503);
    }
}).RequireAuthorization();

app.MapPost("/api/quizzes/{quizId:int}/respostas", async (
    int quizId,
    QuizRequest request,
    QuizRepository repository,
    HttpContext context,
    IAntiforgery antiforgery,
    CancellationToken cancellationToken) =>
{
    if (quizId <= 0)
    {
        return Results.BadRequest(new
        {
            mensagem = "Informe um quiz válido."
        });
    }

    if (!int.TryParse(
        context.User.FindFirstValue(ClaimTypes.NameIdentifier),
        out var usuarioId))
    {
        return Results.Unauthorized();
    }

    try
    {
        await antiforgery.ValidateRequestAsync(context);
    }
    catch (AntiforgeryValidationException)
    {
        return Results.BadRequest(new
        {
            mensagem = "Requisição inválida. Atualize a página."
        });
    }

    if (request.Respostas is null ||
        request.Respostas.Count == 0 ||
        request.Respostas.Any(resposta => resposta is null))
    {
        return Results.BadRequest(new
        {
            mensagem = "Envie as respostas do quiz."
        });
    }

    context.Response.Headers.CacheControl = "no-store";

    try
    {
        var resultado = await repository.CorrigirAsync(
            quizId,
            usuarioId,
            request.Respostas,
            cancellationToken);

        if (resultado is null)
        {
            return Results.NotFound(new
            {
                mensagem = "Quiz não encontrado."
            });
        }

        return Results.Ok(resultado);
    }
    catch (ArgumentException exception)
    {
        return Results.BadRequest(new
        {
            mensagem = exception.Message
        });
    }
    catch (InvalidOperationException)
    {
        return Results.Problem(
            title: "O quiz está indisponível no momento.",
            statusCode: 503);
    }
}).RequireAuthorization();

app.MapPost("/api/trilhas/{trilhaId:int}/avaliacao/tentativas", async (
    int trilhaId,
    QuizTrilhaRepository repository,
    HttpContext context,
    IAntiforgery antiforgery,
    CancellationToken cancellationToken) =>
{
    if (trilhaId <= 0)
    {
        return Results.BadRequest(new
        {
            mensagem = "Informe uma trilha válida."
        });
    }

    if (!int.TryParse(
        context.User.FindFirstValue(ClaimTypes.NameIdentifier),
        out var usuarioId))
    {
        return Results.Unauthorized();
    }

    try
    {
        await antiforgery.ValidateRequestAsync(context);
    }
    catch (AntiforgeryValidationException)
    {
        return Results.BadRequest(new
        {
            mensagem = "Requisição inválida. Atualize a página."
        });
    }

    context.Response.Headers.CacheControl = "no-store";

    try
    {
        var tentativa = await repository.IniciarOuRetomarAsync(
            usuarioId,
            trilhaId,
            cancellationToken);

        if (tentativa is null)
        {
            return Results.NotFound(new
            {
                mensagem = "Esta trilha ainda não possui avaliação final."
            });
        }

        return Results.Ok(tentativa);
    }
    catch (SqlException exception)
        when (exception.Number is 51000 or 1205)
    {
        return Results.Problem(
            title: "Não foi possível iniciar a tentativa. Tente novamente.",
            statusCode: 503);
    }
    catch (SqlException exception)
        when (exception.Number is 51001 or 51002)
    {
        return Results.Problem(
            title: "O banco de questões desta avaliação está incompleto.",
            statusCode: 503);
    }
    catch (InvalidOperationException)
    {
        return Results.Problem(
            title: "A avaliação está indisponível no momento.",
            statusCode: 503);
    }
}).RequireAuthorization();

app.MapPost("/api/avaliacao-trilha/tentativas/{tentativaId:int}/respostas", async (
    int tentativaId,
    QuizTrilhaRequest request,
    QuizTrilhaRepository repository,
    HttpContext context,
    IAntiforgery antiforgery,
    CancellationToken cancellationToken) =>
{
    context.Response.Headers.CacheControl = "no-store";
    if (!int.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var usuarioId))
        return Results.Unauthorized();

    try { await antiforgery.ValidateRequestAsync(context); }
    catch (AntiforgeryValidationException)
    {
        return Results.BadRequest(new { mensagem = "Requisição inválida. Atualize a página." });
    }

    if (tentativaId <= 0 || request.Respostas is null || request.Respostas.Count != 25 ||
        request.Respostas.Any(r => r is null || r.QuestaoTentativaId <= 0 || r.AlternativaTentativaId <= 0) ||
        request.Respostas.Select(r => r.QuestaoTentativaId).Distinct().Count() != 25)
        return Results.BadRequest(new { mensagem = "Responda às 25 questões, sem duplicações." });

    try
    {
        var resultado = await repository.ConcluirAsync(usuarioId, tentativaId, request.Respostas, cancellationToken);
        return resultado is null
            ? Results.NotFound(new { mensagem = "Tentativa não encontrada para este usuário." })
            : Results.Ok(resultado);
    }
    catch (SqlException exception) when (exception.Number == 51010)
    {
        return Results.BadRequest(new { mensagem = exception.Message });
    }
    catch (SqlException exception) when (exception.Number is 51011 or 1205)
    {
        return Results.Problem(title: "Não foi possível concluir a avaliação. Tente novamente.", statusCode: 503);
    }
    catch (InvalidOperationException)
    {
        return Results.Problem(title: "O resultado está indisponível no momento.", statusCode: 503);
    }
}).RequireAuthorization();

app.MapGet("/api/avaliacao-trilha/historico", async (
    QuizTrilhaRepository repository, HttpContext context, CancellationToken cancellationToken) =>
{
    context.Response.Headers.CacheControl = "no-store";
    if (!int.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var usuarioId))
        return Results.Unauthorized();
    return Results.Ok(await repository.ListarHistoricoAsync(usuarioId, cancellationToken));
}).RequireAuthorization();

app.MapGet("/api/avaliacao-trilha/tentativas/{tentativaId:int}", async (
    int tentativaId, QuizTrilhaRepository repository, HttpContext context,
    CancellationToken cancellationToken) =>
{
    context.Response.Headers.CacheControl = "no-store";
    if (!int.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var usuarioId))
        return Results.Unauthorized();
    if (tentativaId <= 0)
        return Results.BadRequest(new { mensagem = "Informe uma tentativa válida." });
    var resultado = await repository.BuscarResultadoAsync(usuarioId, tentativaId, cancellationToken);
    return resultado is null
        ? Results.NotFound(new { mensagem = "Revisão não disponível para esta tentativa." })
        : Results.Ok(resultado);
}).RequireAuthorization();

app.MapPost("/api/tutor/perguntar", async (
    TutorPerguntaRequest request,
    HttpContext context,
    IAntiforgery antiforgery,
    AulaRepository aulas,
    TutorConteudoService conteudos,
    TutorBaseConhecimento baseConhecimento,
    TutorService tutor,
    IOptions<TutorOptions> options,
    ILogger<Program> logger,
    CancellationToken cancellationToken) =>
{
    context.Response.Headers.CacheControl = "no-store";

    if (!int.TryParse(
        context.User.FindFirstValue(ClaimTypes.NameIdentifier),
        out _))
    {
        return Results.Unauthorized();
    }

    try
    {
        await antiforgery.ValidateRequestAsync(context);
    }
    catch (AntiforgeryValidationException)
    {
        return Results.BadRequest(new
        {
            mensagem = "Sessão de segurança inválida. Atualize a página."
        });
    }

    if (request.AulaId <= 0 ||
        string.IsNullOrWhiteSpace(request.Pergunta) ||
        request.Pergunta.Trim().Length is < 3 or > 1000)
    {
        return Results.BadRequest(new
        {
            mensagem =
                "Informe uma aula válida e uma pergunta de 3 a 1000 caracteres."
        });
    }

    var configuracao = options.Value;

    if (!configuracao.Habilitado ||
        string.IsNullOrWhiteSpace(configuracao.Modelo))
    {
        return Results.Json(
            new { mensagem = "O tutor está indisponível no momento." },
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }

    try
    {
        var aula = await aulas.BuscarPorIdAsync(
            request.AulaId,
            cancellationToken);

        if (aula is null)
        {
            return Results.NotFound(new
            {
                mensagem = "Aula não encontrada."
            });
        }

        var conteudo = await conteudos.ObterAsync(
            aula.Id,
            aula.ModuloId,
            cancellationToken);

        if (string.IsNullOrWhiteSpace(conteudo))
        {
            return Results.Json(
                new
                {
                    mensagem = "Esta aula ainda não possui conteúdo para o tutor."
                },
                statusCode: StatusCodes.Status503ServiceUnavailable);
        }

        var inicioBusca = System.Diagnostics.Stopwatch.StartNew();
        var trechos = baseConhecimento.Buscar(request.Pergunta.Trim(), conteudo);
        logger.LogInformation("Busca RAG: {Milissegundos} ms, {Trechos} trechos, {Caracteres} caracteres.",
            inicioBusca.ElapsedMilliseconds, trechos.Count, trechos.Sum(t => t.Texto.Length));
        var inicioGeracao = System.Diagnostics.Stopwatch.StartNew();
        var resposta = await tutor.ResponderComTrechosAsync(
            trechos,
            request.Pergunta.Trim(),
            cancellationToken);

        logger.LogInformation("Geração do tutor: {Milissegundos} ms.", inicioGeracao.ElapsedMilliseconds);
        return Results.Ok(new TutorRespostaResponse(aula.Id, resposta.Resposta,
            baseConhecimento.ReferenciasUsadas(resposta.Trechos), resposta.Trechos));
    }
    catch (OperationCanceledException)
        when (!cancellationToken.IsCancellationRequested)
    {
        return Results.Json(
            new { mensagem = "O tutor demorou para responder. Tente novamente." },
            statusCode: StatusCodes.Status504GatewayTimeout);
    }
    catch (HttpRequestException exception)
    {
        logger.LogWarning(
            "Falha na consulta do tutor ao provedor. HTTP: {StatusCode}",
            exception.StatusCode is { } code ? (int)code : 0);

        var mensagem = exception.StatusCode switch
        {
            System.Net.HttpStatusCode.Unauthorized =>
                "O Ollama recusou o acesso. Confira a configuração local.",
            System.Net.HttpStatusCode.Forbidden =>
                "O Ollama recusou o acesso. Confira a configuração local.",
            System.Net.HttpStatusCode.NotFound =>
                "Modelo local não encontrado. Execute: ollama pull qwen2.5:7b.",
            System.Net.HttpStatusCode.TooManyRequests =>
                "O serviço local está ocupado. Aguarde e tente novamente.",
            _ => "Não foi possível consultar a IA local. Verifique se o Ollama está aberto."
        };

        return Results.Json(
            new { mensagem },
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }
    catch (Exception exception)
        when (exception is InvalidOperationException
            or InvalidOperationException
            or System.Text.Json.JsonException
            or IOException
            or Microsoft.Data.SqlClient.SqlException)
    {
        // Registra somente o tipo do erro, sem chave ou pergunta.
        logger.LogWarning(
            "Falha no tutor. Tipo: {ErrorType}",
            exception.GetType().Name);

        return Results.Json(
            new { mensagem = "Não foi possível responder agora. Tente novamente." },
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }
})
.RequireAuthorization()
.RequireRateLimiting("tutor");

app.Run();
