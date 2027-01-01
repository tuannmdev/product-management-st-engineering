namespace ProductCatalog.Application.Features.Products;

public sealed class ProductImageResponse
{
    public Guid Id { get; init; }

    public string Url { get; init; } = string.Empty;

    public string ContentType { get; init; } = string.Empty;

    public long SizeBytes { get; init; }

    public int SortOrder { get; init; }

    public bool IsPrimary { get; init; }
}
