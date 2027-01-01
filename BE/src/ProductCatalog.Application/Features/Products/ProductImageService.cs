using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Application.Common.Exceptions;
using ProductCatalog.Application.Features.Products.Images;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Features.Products;

public class ProductImageService(
    IAppDbContext dbContext,
    IFileStorage fileStorage,
    ProductCacheInvalidator cacheInvalidator,
    TimeProvider timeProvider,
    ILogger<ProductImageService> logger)
{
    private const string ProductResource = "Product";
    private const string ImageResource = "Image";
    private const string FileField = "file";

    public async Task<ProductImageResponse> UploadAsync(Guid productId, Stream content, long length, string? declaredContentType, CancellationToken cancellationToken)
    {
        if (length <= 0)
        {
            throw new RequestValidationException(FileField, "The file is empty.");
        }

        if (length > ProductImageRules.MaxFileSizeBytes)
        {
            throw new RequestValidationException(FileField, $"The file must not exceed {ProductImageRules.MaxFileSizeBytes / (1024 * 1024)} MB.");
        }

        await using var buffer = new MemoryStream((int)length);
        await content.CopyToAsync(buffer, cancellationToken);

        if (buffer.Length > ProductImageRules.MaxFileSizeBytes)
        {
            throw new RequestValidationException(FileField, $"The file must not exceed {ProductImageRules.MaxFileSizeBytes / (1024 * 1024)} MB.");
        }

        var format = ImageFormatDetector.Detect(buffer.GetBuffer().AsSpan(0, (int)buffer.Length))
            ?? throw new RequestValidationException(FileField, "Only JPEG, PNG and WebP images are supported.");

        if (!string.IsNullOrWhiteSpace(declaredContentType) && !format.Accepts(declaredContentType))
        {
            throw new RequestValidationException(FileField, "The file content does not match its declared content type.");
        }

        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);
        await dbContext.Database.ExecuteSqlAsync($"SELECT 1 FROM products WHERE id = {productId} FOR UPDATE", cancellationToken);

        var product = await LoadProductAsync(productId, cancellationToken);
        var objectKey = $"products/{productId:N}/{Guid.CreateVersion7():N}{format.Extension}";
        var image = product.AddImage(objectKey, format.ContentType, buffer.Length, timeProvider.GetUtcNow());

        buffer.Position = 0;
        await fileStorage.UploadAsync(objectKey, buffer, format.ContentType, cancellationToken);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch
        {
            await DeleteObjectQuietlyAsync(objectKey);
            throw;
        }

        await cacheInvalidator.InvalidateAsync(productId);

        return image.ToResponse(fileStorage, image.SortOrder == 0);
    }

    public async Task<IReadOnlyList<ProductImageResponse>> ReorderAsync(Guid productId, ReorderImagesRequest request, CancellationToken cancellationToken)
    {
        var product = await LoadProductAsync(productId, cancellationToken);

        var currentIds = product.Images.Select(i => i.Id).ToHashSet();
        if (request.ImageIds.Count != currentIds.Count || !request.ImageIds.All(currentIds.Contains))
        {
            throw new RequestValidationException("imageIds", "The order must contain every image of the product exactly once.");
        }

        product.ReorderImages(request.ImageIds);

        await dbContext.SaveChangesAsync(cancellationToken);
        await cacheInvalidator.InvalidateAsync(productId);

        return product.Images
            .OrderBy(i => i.SortOrder)
            .Select((image, index) => image.ToResponse(fileStorage, index == 0))
            .ToList();
    }

    public async Task DeleteAsync(Guid productId, Guid imageId, CancellationToken cancellationToken)
    {
        var product = await LoadProductAsync(productId, cancellationToken);
        if (!product.Images.Any(i => i.Id == imageId))
        {
            throw new NotFoundException(ImageResource, imageId);
        }

        var removed = product.RemoveImage(imageId);

        await dbContext.SaveChangesAsync(cancellationToken);
        await cacheInvalidator.InvalidateAsync(productId);
        await DeleteObjectQuietlyAsync(removed.ObjectKey);
    }

    private async Task<Product> LoadProductAsync(Guid productId, CancellationToken cancellationToken)
    {
        return await dbContext.Products
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == productId, cancellationToken)
            ?? throw new NotFoundException(ProductResource, productId);
    }

    private async Task DeleteObjectQuietlyAsync(string objectKey)
    {
        try
        {
            await fileStorage.DeleteAsync(objectKey, CancellationToken.None);
        }
        catch (Exception exception)
        {
            logger.LogWarning(exception, "Failed to delete object {ObjectKey} from storage", objectKey);
        }
    }
}
