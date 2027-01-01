using System.Text.Json;

namespace ProductCatalog.Application.Features.Products;

public interface IProductDetailsInput
{
    string Name { get; }

    string? Slug { get; }

    string? Description { get; }

    Guid CategoryId { get; }

    Guid? BrandId { get; }

    decimal BasePrice { get; }

    string? Currency { get; }

    Dictionary<string, JsonElement>? Attributes { get; }
}
