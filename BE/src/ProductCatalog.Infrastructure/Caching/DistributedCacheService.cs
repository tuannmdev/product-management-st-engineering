using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Logging;
using ProductCatalog.Application.Abstractions;

namespace ProductCatalog.Infrastructure.Caching;

public class DistributedCacheService(IDistributedCache cache, ILogger<DistributedCacheService> logger) : ICacheService
{
    private const string VersionKeyPrefix = "version:";
    private const double MaxJitterRatio = 0.1;

    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    public async Task<T?> GetAsync<T>(string key, CancellationToken cancellationToken = default)
    {
        try
        {
            var payload = await cache.GetAsync(key, cancellationToken);
            return payload is null ? default : JsonSerializer.Deserialize<T>(payload, SerializerOptions);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            logger.LogWarning(exception, "Cache read failed for key {CacheKey}", key);
            return default;
        }
    }

    public async Task SetAsync<T>(string key, T value, TimeSpan timeToLive, CancellationToken cancellationToken = default)
    {
        try
        {
            var payload = JsonSerializer.SerializeToUtf8Bytes(value, SerializerOptions);
            var options = new DistributedCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = WithJitter(timeToLive)
            };

            await cache.SetAsync(key, payload, options, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            logger.LogWarning(exception, "Cache write failed for key {CacheKey}", key);
        }
    }

    public async Task<T> GetOrCreateAsync<T>(string key, Func<CancellationToken, Task<T>> factory, TimeSpan timeToLive, CancellationToken cancellationToken = default)
    {
        var cached = await GetAsync<T>(key, cancellationToken);
        if (cached is not null)
        {
            return cached;
        }

        var value = await factory(cancellationToken);
        await SetAsync(key, value, timeToLive, cancellationToken);
        return value;
    }

    public async Task RemoveAsync(string key, CancellationToken cancellationToken = default)
    {
        try
        {
            await cache.RemoveAsync(key, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            logger.LogWarning(exception, "Cache removal failed for key {CacheKey}", key);
        }
    }

    public async Task<string> GetVersionAsync(string group, CancellationToken cancellationToken = default)
    {
        var key = VersionKeyPrefix + group;

        try
        {
            var version = await cache.GetStringAsync(key, cancellationToken);
            if (version is not null)
            {
                return version;
            }

            version = NewVersion();
            await cache.SetStringAsync(key, version, cancellationToken);
            return version;
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            logger.LogWarning(exception, "Cache version lookup failed for group {CacheGroup}", group);
            return NewVersion();
        }
    }

    public async Task BumpVersionAsync(string group, CancellationToken cancellationToken = default)
    {
        try
        {
            await cache.SetStringAsync(VersionKeyPrefix + group, NewVersion(), cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            logger.LogWarning(exception, "Cache version bump failed for group {CacheGroup}", group);
        }
    }

    private static string NewVersion()
    {
        return Guid.NewGuid().ToString("N");
    }

    private static TimeSpan WithJitter(TimeSpan timeToLive)
    {
        return timeToLive + TimeSpan.FromMilliseconds(timeToLive.TotalMilliseconds * MaxJitterRatio * Random.Shared.NextDouble());
    }
}
