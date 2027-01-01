namespace ProductCatalog.IntegrationTests.Infrastructure;

public static class ProductPayloads
{
    private static readonly (string Size, string Color)[] Combinations =
    [
        ("S", "Black"), ("M", "Black"), ("L", "Black"),
        ("S", "White"), ("M", "White"), ("L", "White")
    ];

    public static string UniqueSuffix()
    {
        return Guid.NewGuid().ToString("N")[..10];
    }

    public static object TShirt(Guid categoryId, string suffix, int variantCount = 1, int stockQuantity = 10, string? sku = null)
    {
        return new
        {
            name = $"Integration Tee {suffix}",
            categoryId,
            basePrice = 199000m,
            attributes = new { material = "Cotton", fit = "Regular" },
            variants = Combinations.Take(variantCount).Select((combination, index) => new
            {
                sku = sku ?? $"IT-{suffix}-{index}",
                price = 199000m,
                stockQuantity,
                options = new { size = combination.Size, color = combination.Color }
            }).ToArray()
        };
    }

    public static object Details(Guid categoryId, string name, string material = "Cotton")
    {
        return new
        {
            name,
            categoryId,
            basePrice = 249000m,
            attributes = new { material }
        };
    }
}
