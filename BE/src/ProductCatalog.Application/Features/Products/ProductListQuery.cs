using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Application.Features.Products;

public sealed class ProductListQuery
{
    public int Page { get; init; } = 1;

    public int PageSize { get; init; } = ProductRules.DefaultPageSize;

    public string? Search { get; init; }

    public Guid? CategoryId { get; init; }

    public Guid? BrandId { get; init; }

    public ProductStatus? Status { get; init; }

    public decimal? MinPrice { get; init; }

    public decimal? MaxPrice { get; init; }

    public string? Sort { get; init; }

    public Dictionary<string, string>? Attributes { get; init; }
}
