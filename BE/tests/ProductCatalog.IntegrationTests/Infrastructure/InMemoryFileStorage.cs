using System.Collections.Concurrent;
using ProductCatalog.Application.Abstractions;

namespace ProductCatalog.IntegrationTests.Infrastructure;

public sealed class InMemoryFileStorage : IFileStorage
{
    public const string PublicBaseUrl = "http://storage.test";

    private readonly ConcurrentDictionary<string, byte[]> _objects = new(StringComparer.Ordinal);

    public IReadOnlyDictionary<string, byte[]> Objects => _objects;

    public async Task UploadAsync(string objectKey, Stream content, string contentType, CancellationToken cancellationToken = default)
    {
        using var buffer = new MemoryStream();
        await content.CopyToAsync(buffer, cancellationToken);
        _objects[objectKey] = buffer.ToArray();
    }

    public Task DeleteAsync(string objectKey, CancellationToken cancellationToken = default)
    {
        _objects.TryRemove(objectKey, out _);
        return Task.CompletedTask;
    }

    public string GetPublicUrl(string objectKey)
    {
        return $"{PublicBaseUrl}/{objectKey}";
    }
}
