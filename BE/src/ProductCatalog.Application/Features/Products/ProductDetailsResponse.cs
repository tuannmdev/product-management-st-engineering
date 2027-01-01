using System.Text.Json;
using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Application.Features.Products;

public sealed class ProductDetailsResponse
{
    public Guid Id { get; init; }

    public string Name { get; init; } = string.Empty;

    public string Slug { get; init; } = string.Empty;

    public string? Description { get; init; }

    public Guid CategoryId { get; init; }

    public string CategoryName { get; init; } = string.Empty;

    public Guid? BrandId { get; init; }

    public string? BrandName { get; init; }

    public ProductStatus Status { get; init; }

    public decimal BasePrice { get; init; }

    public string Currency { get; init; } = string.Empty;

    public JsonElement Attributes { get; init; }

    public IReadOnlyList<ProductVariantResponse> Variants { get; init; } = [];

    public IReadOnlyList<ProductImageResponse> Images { get; init; } = [];

    public DateTimeOffset CreatedAt { get; init; }

    public DateTimeOffset UpdatedAt { get; init; }

    public uint Version { get; init; }
}
