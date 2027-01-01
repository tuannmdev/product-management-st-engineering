namespace ProductCatalog.Application.Features.Products;

public static class ProductRules
{
    public const int NameMaxLength = 200;

    public const int SlugMaxLength = 220;

    public const int DescriptionMaxLength = 4000;

    public const decimal MaxPrice = 1_000_000_000_000m;

    public const string DefaultCurrency = "VND";

    public const string CurrencyPattern = "^[A-Za-z]{3}$";

    public const int SkuMaxLength = 64;

    public const string SkuPattern = "^[A-Za-z0-9][A-Za-z0-9._-]*$";

    public const int MaxStockQuantity = 1_000_000;

    public const int MaxVariantsPerRequest = 100;

    public const int MaxAttributes = 50;

    public const int MaxPageSize = 100;

    public const int DefaultPageSize = 20;

    public const int SearchMaxLength = 200;

    public const int MaxAttributeFilters = 10;

    public const string DefaultSort = "-createdAt";

    public static readonly IReadOnlyList<string> SortOptions = ["name", "-name", "price", "-price", "createdAt", "-createdAt"];
}
