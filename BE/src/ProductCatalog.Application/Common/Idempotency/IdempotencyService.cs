using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Application.Common.Exceptions;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Common.Idempotency;

public class IdempotencyService(IAppDbContext dbContext, ICurrentUser currentUser, TimeProvider timeProvider)
{
    public const int MaxKeyLength = 100;

    private static readonly TimeSpan RecordLifetime = TimeSpan.FromHours(24);
    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web);

    public async Task<IdempotentResult<T>> ExecuteAsync<T>(string? key, string scope, object request, int statusCode, Func<CancellationToken, Task<T>> action, CancellationToken cancellationToken)
    {
        if (key is null)
        {
            return new IdempotentResult<T>(await action(cancellationToken), false);
        }

        if (string.IsNullOrWhiteSpace(key) || key.Length > MaxKeyLength)
        {
            throw new RequestValidationException("Idempotency-Key", $"The Idempotency-Key header must be between 1 and {MaxKeyLength} characters.");
        }

        var userId = currentUser.UserId ?? throw new UnauthorizedException("An authenticated user is required.");
        var requestHash = ComputeHash(scope, request);
        var now = timeProvider.GetUtcNow();

        var existing = await FindAsync(key, userId, cancellationToken);
        if (existing is not null)
        {
            if (existing.ExpiresAt > now)
            {
                return Replay<T>(existing, requestHash);
            }

            await dbContext.IdempotencyRecords
                .Where(r => r.Key == key && r.UserId == userId)
                .ExecuteDeleteAsync(cancellationToken);
        }

        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);

        var record = new IdempotencyRecord(key, userId, requestHash, now, now.Add(RecordLifetime));
        dbContext.IdempotencyRecords.Add(record);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (UniqueConstraintViolationException)
        {
            await transaction.RollbackAsync(cancellationToken);
            dbContext.ChangeTracker.Clear();

            var winner = await FindAsync(key, userId, cancellationToken)
                ?? throw new ConflictException("idempotency_conflict", "A request with the same idempotency key is being processed.");

            return Replay<T>(winner, requestHash);
        }

        var result = await action(cancellationToken);

        record.Complete(statusCode, JsonSerializer.Serialize(result, SerializerOptions));
        await dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return new IdempotentResult<T>(result, false);
    }

    private static IdempotentResult<T> Replay<T>(IdempotencyRecord record, string requestHash)
    {
        if (!string.Equals(record.RequestHash, requestHash, StringComparison.Ordinal))
        {
            throw new IdempotencyKeyReuseException();
        }

        if (!record.IsCompleted || record.ResponseBody is null)
        {
            throw new ConflictException("idempotency_in_progress", "A request with the same idempotency key is still being processed.");
        }

        var value = JsonSerializer.Deserialize<T>(record.ResponseBody, SerializerOptions)
            ?? throw new InvalidOperationException("The stored idempotent response could not be read.");

        return new IdempotentResult<T>(value, true);
    }

    private static string ComputeHash(string scope, object request)
    {
        var payload = $"{scope}:{JsonSerializer.Serialize(request, request.GetType(), SerializerOptions)}";
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(payload)));
    }

    private Task<IdempotencyRecord?> FindAsync(string key, Guid userId, CancellationToken cancellationToken)
    {
        return dbContext.IdempotencyRecords
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Key == key && r.UserId == userId, cancellationToken);
    }
}
