using System.Net;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Notifications.Domain;
using Testcontainers.MsSql;
using Testcontainers.Redis;

namespace Fenixa.IntegrationTests.Infrastructure;

[CollectionDefinition(CollectionName)]
public sealed class IntegrationCollection : ICollectionFixture<FenixaIntegrationFixture>
{
    public const string CollectionName = "FenixaIntegration";
}

public sealed class FenixaIntegrationFixture : IAsyncLifetime
{
    private readonly MsSqlContainer _msSqlContainer = new MsSqlBuilder()
        .WithImage("mcr.microsoft.com/mssql/server:2022-latest")
        .Build();

    private readonly RedisContainer _redisContainer = new RedisBuilder()
        .WithImage("redis:7-alpine")
        .Build();

    private string _tempContentRoot = string.Empty;
    private FenixaWebApplicationFactory? _factory;

    public CapturingEmailInbox EmailInbox { get; } = new();

    public string SqlConnectionString { get; private set; } = string.Empty;

    public IServiceProvider Services => _factory?.Services
        ?? throw new InvalidOperationException("WebApplicationFactory has not been initialized.");

    public async Task InitializeAsync()
    {
        await Task.WhenAll(
            _msSqlContainer.StartAsync(),
            _redisContainer.StartAsync());

        var sqlBuilder = new SqlConnectionStringBuilder(_msSqlContainer.GetConnectionString())
        {
            InitialCatalog = "FenixaIntegrationDb",
            TrustServerCertificate = true,
            MultipleActiveResultSets = true
        };

        SqlConnectionString = sqlBuilder.ConnectionString;
        var redisConnectionString = $"{_redisContainer.GetConnectionString()},abortConnect=false";

        _tempContentRoot = PrepareTempContentRoot(SqlConnectionString, redisConnectionString);

        Environment.SetEnvironmentVariable("ASPNETCORE_CONTENTROOT", _tempContentRoot);
        Environment.SetEnvironmentVariable("ConnectionStrings__DefaultConnection", SqlConnectionString);
        Environment.SetEnvironmentVariable("ConnectionStrings__Redis", redisConnectionString);

        _factory = new FenixaWebApplicationFactory(_tempContentRoot, EmailInbox);

        // Trigger host startup and database migrations once
        using var warmupClient = CreateHttpsClient();
        _ = await warmupClient.GetAsync("/api/v1/content/decks?visibility=public&page=1&pageSize=1");
    }

    public HttpClient CreateHttpsClient(CookieContainer? cookieContainer = null)
    {
        if (_factory is null)
        {
            throw new InvalidOperationException("Fixture is not initialized.");
        }

        if (cookieContainer is null)
        {
            return _factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                BaseAddress = new Uri("https://localhost"),
                AllowAutoRedirect = false,
                HandleCookies = true
            });
        }

        var innerHandler = _factory.Server.CreateHandler();
        var cookieHandler = new CookieWrappingHandler(cookieContainer, innerHandler);

        return new HttpClient(cookieHandler)
        {
            BaseAddress = new Uri("https://localhost")
        };
    }

    public async Task DisposeAsync()
    {
        if (_factory is not null)
        {
            await _factory.DisposeAsync();
        }

        Environment.SetEnvironmentVariable("ASPNETCORE_CONTENTROOT", null);
        Environment.SetEnvironmentVariable("ConnectionStrings__DefaultConnection", null);
        Environment.SetEnvironmentVariable("ConnectionStrings__Redis", null);

        await Task.WhenAll(
            _msSqlContainer.DisposeAsync().AsTask(),
            _redisContainer.DisposeAsync().AsTask());

        if (!string.IsNullOrWhiteSpace(_tempContentRoot) && Directory.Exists(_tempContentRoot))
        {
            try
            {
                Directory.Delete(_tempContentRoot, recursive: true);
            }
            catch
            {
                // Ignore temp cleanup locks on Windows
            }
        }
    }

    private static string PrepareTempContentRoot(string sqlConnectionString, string redisConnectionString)
    {
        var root = Path.Combine(Path.GetTempPath(), $"fenixa-tests-{Guid.NewGuid():N}");
        var keysDir = Path.Combine(root, "keys");
        Directory.CreateDirectory(keysDir);

        using var rsa = RSA.Create(2048);
        File.WriteAllText(Path.Combine(keysDir, "private.pem"), rsa.ExportRSAPrivateKeyPem());
        File.WriteAllText(Path.Combine(keysDir, "public.pem"), rsa.ExportRSAPublicKeyPem());

        var appSettings = new
        {
            Logging = new
            {
                LogLevel = new
                {
                    Default = "Warning",
                    Microsoft_AspNetCore = "Warning"
                }
            },
            AllowedHosts = "*",
            ConnectionStrings = new
            {
                DefaultConnection = sqlConnectionString,
                Redis = redisConnectionString
            },
            Smtp = new
            {
                Host = "localhost",
                Port = 2525,
                Username = "test",
                Password = "test",
                UseSsl = false
            },
            Jwt = new
            {
                Issuer = "FenixaService",
                Audience = "FenixaClient"
            },
            AccessToken = new
            {
                LifetimeMinutes = 15
            },
            RefreshToken = new
            {
                LifetimeDays = 7
            },
            Gemini = new
            {
                EncryptionKey = ""
            }
        };

        File.WriteAllText(
            Path.Combine(root, "appsettings.json"),
            JsonSerializer.Serialize(appSettings, new JsonSerializerOptions { WriteIndented = true }));

        return root;
    }

    private sealed class FenixaWebApplicationFactory : WebApplicationFactory<Program>
    {
        private readonly string _contentRoot;
        private readonly CapturingEmailInbox _emailInbox;

        public FenixaWebApplicationFactory(string contentRoot, CapturingEmailInbox emailInbox)
        {
            _contentRoot = contentRoot;
            _emailInbox = emailInbox;
        }

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Production");
            builder.UseContentRoot(_contentRoot);

            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IEmailSender>();
                services.RemoveAll<ITemplateRenderer>();

                services.AddSingleton<IEmailSender>(_emailInbox);
                services.AddSingleton<ITemplateRenderer>(_emailInbox);
            });
        }
    }

    private sealed class CookieWrappingHandler : DelegatingHandler
    {
        private readonly CookieContainer _cookieContainer;

        public CookieWrappingHandler(CookieContainer cookieContainer, HttpMessageHandler innerHandler)
            : base(innerHandler)
        {
            _cookieContainer = cookieContainer;
        }

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            if (request.RequestUri is not null)
            {
                var cookieHeader = _cookieContainer.GetCookieHeader(request.RequestUri);
                if (!string.IsNullOrEmpty(cookieHeader))
                {
                    request.Headers.Remove("Cookie");
                    request.Headers.TryAddWithoutValidation("Cookie", cookieHeader);
                }
            }

            var response = await base.SendAsync(request, cancellationToken);

            if (request.RequestUri is not null && response.Headers.TryGetValues("Set-Cookie", out var setCookies))
            {
                foreach (var header in setCookies)
                {
                    _cookieContainer.SetCookies(request.RequestUri, header);
                }
            }

            return response;
        }
    }
}
