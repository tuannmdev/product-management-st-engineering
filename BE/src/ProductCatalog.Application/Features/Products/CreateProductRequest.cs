using System.Text.Json;
using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Application.Features.Products;

public sealed class CreateProductRequest : IProductDetailsInput
{
    public string Name { get; init; } = string.Empty;

    public string? Slug { get; init; }

    public string? Description { get; init; }

    public Guid CategoryId { get; init; }

    public Guid? BrandId { get; init; }

    public decimal BasePrice { get; init; }

    public string? Currency { get; init; }

    public ProductStatus? Status { get; init; }

    public Dictionary<string, JsonElement>? Attributes { get; init; }

    public List<CreateVariantRequest> Variants { get; init; } = [];
}
