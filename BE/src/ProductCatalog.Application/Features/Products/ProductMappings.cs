using ProductCatalog.Application.Abstractions;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Features.Products;

public static class ProductMappings
{
    public static ProductDetailsResponse ToDetailsResponse(this Product product, IFileStorage fileStorage)
    {
        var images = product.Images.OrderBy(i => i.SortOrder).ToList();

        return new ProductDetailsResponse
        {
            Id = product.Id,
            Name = product.Name,
            Slug = product.Slug,
            Description = product.Description,
            CategoryId = product.CategoryId,
            CategoryName = product.Category.Name,
            BrandId = product.BrandId,
            BrandName = product.Brand?.Name,
            Status = product.Status,
            BasePrice = product.BasePrice,
            Currency = product.Currency,
            Attributes = product.Attributes.RootElement.Clone(),
            Variants = product.Variants
                .OrderBy(v => v.CreatedAt)
                .ThenBy(v => v.Sku, StringComparer.Ordinal)
                .Select(v => v.ToResponse())
                .ToList(),
            Images = images.Select((image, index) => image.ToResponse(fileStorage, index == 0)).ToList(),
            CreatedAt = product.CreatedAt,
            UpdatedAt = product.UpdatedAt,
            Version = product.Version
        };
    }

    public static ProductVariantResponse ToResponse(this ProductVariant variant)
    {
        return new ProductVariantResponse
        {
            Id = variant.Id,
            ProductId = variant.ProductId,
            Sku = variant.Sku,
            Price = variant.Price,
            StockQuantity = variant.StockQuantity,
            Options = variant.Options.RootElement.Clone(),
            UpdatedAt = variant.UpdatedAt,
            Version = variant.Version
        };
    }

    public static ProductImageResponse ToResponse(this ProductImage image, IFileStorage fileStorage, bool isPrimary)
    {
        return new ProductImageResponse
        {
            Id = image.Id,
            Url = fileStorage.GetPublicUrl(image.ObjectKey),
            ContentType = image.ContentType,
            SizeBytes = image.SizeBytes,
            SortOrder = image.SortOrder,
            IsPrimary = isPrimary
        };
    }
}
