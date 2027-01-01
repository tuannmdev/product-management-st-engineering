using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Application.Features.Products;

public sealed class ProductListItemResponse
{
    public Guid Id { get; init; }

    public string Name { get; init; } = string.Empty;

    public string Slug { get; init; } = string.Empty;

    public Guid CategoryId { get; init; }

    public string CategoryName { get; init; } = string.Empty;

    public Guid? BrandId { get; init; }

    public string? BrandName { get; init; }

    public ProductStatus Status { get; init; }

    public decimal BasePrice { get; init; }

    public string Currency { get; init; } = string.Empty;

    public decimal? MinPrice { get; init; }

    public decimal? MaxPrice { get; init; }

    public int TotalStock { get; init; }

    public int VariantCount { get; init; }

    public string? PrimaryImageUrl { get; init; }

    public DateTimeOffset CreatedAt { get; init; }

    public DateTimeOffset UpdatedAt { get; init; }
}
