using System.Text.Json;

namespace ProductCatalog.Application.Features.Products;

public sealed class UpdateProductRequest : IProductDetailsInput
{
    public string Name { get; init; } = string.Empty;

    public string? Slug { get; init; }

    public string? Description { get; init; }

    public Guid CategoryId { get; init; }

    public Guid? BrandId { get; init; }

    public decimal BasePrice { get; init; }

    public string? Currency { get; init; }

    public Dictionary<string, JsonElement>? Attributes { get; init; }
}
