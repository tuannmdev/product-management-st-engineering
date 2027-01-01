namespace ProductCatalog.Application.Abstractions;

public interface IFileStorage
{
    Task UploadAsync(string objectKey, Stream content, string contentType, CancellationToken cancellationToken = default);

    Task DeleteAsync(string objectKey, CancellationToken cancellationToken = default);

    string GetPublicUrl(string objectKey);
}
