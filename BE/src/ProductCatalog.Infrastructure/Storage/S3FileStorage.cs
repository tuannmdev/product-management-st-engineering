using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.Extensions.Options;
using ProductCatalog.Application.Abstractions;

namespace ProductCatalog.Infrastructure.Storage;

public class S3FileStorage(IAmazonS3 s3, IOptions<StorageOptions> options) : IFileStorage
{
    private const string ImmutableCacheControl = "public, max-age=31536000, immutable";

    public async Task UploadAsync(string objectKey, Stream content, string contentType, CancellationToken cancellationToken = default)
    {
        var request = new PutObjectRequest
        {
            BucketName = options.Value.Bucket,
            Key = objectKey,
            InputStream = content,
            ContentType = contentType,
            AutoCloseStream = false
        };
        request.Headers.CacheControl = ImmutableCacheControl;

        await s3.PutObjectAsync(request, cancellationToken);
    }

    public async Task DeleteAsync(string objectKey, CancellationToken cancellationToken = default)
    {
        await s3.DeleteObjectAsync(options.Value.Bucket, objectKey, cancellationToken);
    }

    public string GetPublicUrl(string objectKey)
    {
        return $"{options.Value.PublicBaseUrl.TrimEnd('/')}/{options.Value.Bucket}/{objectKey}";
    }
}
