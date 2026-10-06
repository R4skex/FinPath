# API FinPath

API ASP.NET Core em C# com conexão ao SQL Server. Requer SDK .NET 8 ou superior e runtime .NET 8.

## Configuração local

Abra o PowerShell nesta pasta (`FinPath/backend`). O banco deve existir previamente; esta etapa não cria banco nem tabelas.

Com autenticação do Windows, substitua servidor e banco pelos valores mostrados no SQL Server Management Studio:

```powershell
dotnet user-secrets set 'ConnectionStrings:FinPath' 'Server=localhost\SQLEXPRESS;Database=FinPath;Integrated Security=True;Encrypt=True;TrustServerCertificate=True;Connect Timeout=5'
```

Com autenticação do SQL Server, execute localmente e substitua os campos:

```powershell
dotnet user-secrets set 'ConnectionStrings:FinPath' 'Server=SEU_SERVIDOR;Database=SEU_BANCO;User Id=SEU_USUARIO;Password=SUA_SENHA;Encrypt=True;TrustServerCertificate=True;Connect Timeout=5'
```

`TrustServerCertificate=True` destina-se ao desenvolvimento local com certificado não confiável. Em produção, use certificado válido e `TrustServerCertificate=False`.

As credenciais ficam nos User Secrets fora do repositório. User Secrets não criptografa os valores e serve apenas ao desenvolvimento. Nunca coloque senhas no frontend ou no appsettings versionado. Caracteres especiais como ponto e vírgula na senha exigem escape conforme a sintaxe de connection strings do SQL Server.

O ASP.NET Core carrega User Secrets no ambiente Development. Também aceita a variável de ambiente `ConnectionStrings__FinPath`. Arquivos `.env` não são carregados automaticamente.

## Executar e conferir

```powershell
dotnet restore
dotnet run
```

Em outro terminal:

```powershell
Invoke-RestMethod http://localhost:5050/api/health
Invoke-RestMethod http://localhost:5050/api/health/database
```

O primeiro endpoint verifica a API; o segundo abre a conexão e executa `SELECT 1`, sem alterar dados. O segundo só existe em Development e retorna HTTP 503 se faltar configuração ou a conexão falhar.

Cadastro, login e diagnóstico do frontend ainda usam o fluxo demonstrativo. Esta base prepara a conexão; endpoints de negócio e integração dos formulários serão implementados posteriormente.
