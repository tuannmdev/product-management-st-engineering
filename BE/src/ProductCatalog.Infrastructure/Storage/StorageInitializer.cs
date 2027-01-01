using Amazon.S3;
using Amazon.S3.Util;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ProductCatalog.Infrastructure.Storage;

public class StorageInitializer(IAmazonS3 s3, IOptions<StorageOptions> options, ILogger<StorageInitializer> logger) : IHostedService
{
    private const int MaxAttempts = 5;
    private static readonly TimeSpan RetryDelay = TimeSpan.FromSeconds(2);

    public async Task StartAsync(CancellationToken cancellationToken)
    {
        var bucket = options.Value.Bucket;

        for (var attempt = 1; attempt <= MaxAttempts; attempt++)
        {
            try
            {
                if (!await AmazonS3Util.DoesS3BucketExistV2Async(s3, bucket))
                {
                    await s3.PutBucketAsync(bucket, cancellationToken);
                    logger.LogInformation("Created storage bucket {Bucket}", bucket);
                }

                return;
            }
            catch (Exception exception) when (exception is not OperationCanceledException && attempt < MaxAttempts)
            {
                logger.LogWarning(exception, "Storage is not ready yet (attempt {Attempt}/{MaxAttempts})", attempt, MaxAttempts);
                await Task.Delay(RetryDelay, cancellationToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                logger.LogError(exception, "Could not ensure storage bucket {Bucket}; image uploads will fail until storage is available", bucket);
            }
        }
    }

    public Task StopAsync(CancellationToken cancellationToken)
    {
        return Task.CompletedTask;
    }
}
