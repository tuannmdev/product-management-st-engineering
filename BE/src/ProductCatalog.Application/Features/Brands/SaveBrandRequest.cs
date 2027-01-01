namespace ProductCatalog.Application.Features.Brands;

public sealed class SaveBrandRequest
{
    public string Name { get; init; } = string.Empty;

    public string? Slug { get; init; }
}
