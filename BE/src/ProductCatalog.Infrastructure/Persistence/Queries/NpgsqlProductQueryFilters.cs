using Microsoft.EntityFrameworkCore;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Infrastructure.Persistence.Queries;

public class NpgsqlProductQueryFilters : IProductQueryFilters
{
    private const string EscapeCharacter = "\\";

    public IQueryable<Product> WhereNameOrSkuMatches(IQueryable<Product> products, string term)
    {
        var trimmed = term.Trim();
        var pattern = $"%{Escape(trimmed)}%";
        var sku = trimmed.ToUpperInvariant();

        return products.Where(p =>
            EF.Functions.ILike(p.Name, pattern, EscapeCharacter)
            || p.Variants.Any(v => v.Sku == sku));
    }

    public IQueryable<Product> WhereAttributesContain(IQueryable<Product> products, string json)
    {
        return products.Where(p => EF.Functions.JsonContains(p.Attributes, json));
    }

    public IQueryable<Product> WhereAnyVariantOptionsContain(IQueryable<Product> products, string json)
    {
        return products.Where(p => p.Variants.Any(v => EF.Functions.JsonContains(v.Options, json)));
    }

    private static string Escape(string value)
    {
        return value
            .Replace("\\", "\\\\")
            .Replace("%", "\\%")
            .Replace("_", "\\_");
    }
}
