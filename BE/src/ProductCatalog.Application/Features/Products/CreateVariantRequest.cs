using System.Text.Json;

namespace ProductCatalog.Application.Features.Products;

public sealed class CreateVariantRequest : IVariantInput
{
    public string Sku { get; init; } = string.Empty;

    public decimal Price { get; init; }

    public int StockQuantity { get; init; }

    public Dictionary<string, JsonElement>? Options { get; init; }
}
