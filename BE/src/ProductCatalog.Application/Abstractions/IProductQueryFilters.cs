using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Abstractions;

public interface IProductQueryFilters
{
    IQueryable<Product> WhereNameOrSkuMatches(IQueryable<Product> products, string term);

    IQueryable<Product> WhereAttributesContain(IQueryable<Product> products, string json);

    IQueryable<Product> WhereAnyVariantOptionsContain(IQueryable<Product> products, string json);
}
