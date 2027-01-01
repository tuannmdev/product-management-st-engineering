namespace ProductCatalog.Application.Common.Caching;

public static class CacheKeys
{
    public const string CatalogGroup = "catalog";

    public const string ProductListGroup = "products-list";

    public const string CategoryAttributesGroup = "category-attributes";

    public const string CategoryTree = "categories:tree";

    public const string Brands = "brands:all";

    public const string AttributeDefinitions = "attribute-definitions:all";

    public static string Product(string catalogVersion, Guid productId)
    {
        return $"products:{productId}:{catalogVersion}";
    }

    public static string ProductList(string listVersion, string catalogVersion, string queryHash)
    {
        return $"products:list:{listVersion}:{catalogVersion}:{queryHash}";
    }

    public static string CategoryAttributes(string version, Guid categoryId)
    {
        return $"categories:{categoryId}:attributes:{version}";
    }
}
