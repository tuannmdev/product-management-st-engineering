namespace ProductCatalog.Application.Features.Brands;

public sealed class BrandResponse
{
    public Guid Id { get; init; }

    public string Name { get; init; } = string.Empty;

    public string Slug { get; init; } = string.Empty;

    public uint Version { get; init; }
}
