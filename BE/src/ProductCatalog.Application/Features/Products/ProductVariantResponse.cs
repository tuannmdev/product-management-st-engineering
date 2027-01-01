using System.Text.Json;

namespace ProductCatalog.Application.Features.Products;

public sealed class ProductVariantResponse
{
    public Guid Id { get; init; }

    public Guid ProductId { get; init; }

    public string Sku { get; init; } = string.Empty;

    public decimal Price { get; init; }

    public int StockQuantity { get; init; }

    public JsonElement Options { get; init; }

    public DateTimeOffset UpdatedAt { get; init; }

    public uint Version { get; init; }
}
