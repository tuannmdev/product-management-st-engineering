using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using ProductCatalog.Infrastructure.Persistence;

namespace ProductCatalog.Infrastructure.BackgroundJobs;

public class ExpiredRecordsCleanupService(IServiceScopeFactory scopeFactory, TimeProvider timeProvider, ILogger<ExpiredRecordsCleanupService> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(1);
    private static readonly TimeSpan RefreshTokenRetention = TimeSpan.FromDays(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval, timeProvider);

        do
        {
            try
            {
                await CleanupAsync(stoppingToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                logger.LogWarning(exception, "Cleanup of expired records failed");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    private async Task CleanupAsync(CancellationToken cancellationToken)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var now = timeProvider.GetUtcNow();
        var refreshTokenCutoff = now - RefreshTokenRetention;

        var idempotencyRecords = await dbContext.IdempotencyRecords
            .Where(r => r.ExpiresAt < now)
            .ExecuteDeleteAsync(cancellationToken);

        var refreshTokens = await dbContext.RefreshTokens
            .Where(t => t.ExpiresAt < refreshTokenCutoff)
            .ExecuteDeleteAsync(cancellationToken);

        if (idempotencyRecords + refreshTokens > 0)
        {
            logger.LogInformation("Removed {IdempotencyRecords} idempotency records and {RefreshTokens} refresh tokens", idempotencyRecords, refreshTokens);
        }
    }
}
