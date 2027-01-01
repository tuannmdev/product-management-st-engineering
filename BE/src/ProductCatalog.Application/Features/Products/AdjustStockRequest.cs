namespace ProductCatalog.Application.Features.Products;

public sealed class AdjustStockRequest
{
    public int Delta { get; init; }

    public string? Reason { get; init; }
}
