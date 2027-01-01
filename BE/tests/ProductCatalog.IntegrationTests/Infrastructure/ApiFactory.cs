using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Infrastructure.Storage;
using Testcontainers.PostgreSql;
using Testcontainers.Redis;

namespace ProductCatalog.IntegrationTests.Infrastructure;

public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:16-alpine").Build();
    private readonly RedisContainer _redis = new RedisBuilder("redis:7-alpine").Build();

    public InMemoryFileStorage FileStorage { get; } = new();

    public async Task InitializeAsync()
    {
        await Task.WhenAll(_postgres.StartAsync(), _redis.StartAsync());
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        await DisposeAsync();
        await _postgres.DisposeAsync();
        await _redis.DisposeAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.UseSetting("ConnectionStrings:Postgres", _postgres.GetConnectionString());
        builder.UseSetting("ConnectionStrings:Redis", $"{_redis.GetConnectionString()},abortConnect=false");
        builder.UseSetting("Database:ApplyMigrationsOnStartup", "true");
        builder.UseSetting("Jwt:SigningKey", "integration-tests-signing-key-0123456789abcdef");
        builder.UseSetting("Auth:RefreshCookie:Secure", "false");
        builder.UseSetting("Storage:ServiceUrl", "http://localhost:9");
        builder.UseSetting("Storage:PublicBaseUrl", InMemoryFileStorage.PublicBaseUrl);
        builder.UseSetting("Storage:AccessKey", "test");
        builder.UseSetting("Storage:SecretKey", "test");
        builder.UseSetting("Seed:Enabled", "true");
        builder.UseSetting("Seed:IncludeSampleProducts", "true");
        builder.UseSetting("Seed:AdminEmail", TestUsers.AdminEmail);
        builder.UseSetting("Seed:AdminPassword", TestUsers.AdminPassword);
        builder.UseSetting("Seed:ViewerEmail", TestUsers.ViewerEmail);
        builder.UseSetting("Seed:ViewerPassword", TestUsers.ViewerPassword);
        builder.UseSetting("RateLimiting:PermitLimit", "100000");
        builder.UseSetting("RateLimiting:AuthPermitLimit", "100000");

        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IFileStorage>();
            services.AddSingleton<IFileStorage>(FileStorage);

            var storageInitializers = services
                .Where(d => d.ServiceType == typeof(IHostedService) && d.ImplementationType == typeof(StorageInitializer))
                .ToList();
            foreach (var descriptor in storageInitializers)
            {
                services.Remove(descriptor);
            }
        });
    }
}
