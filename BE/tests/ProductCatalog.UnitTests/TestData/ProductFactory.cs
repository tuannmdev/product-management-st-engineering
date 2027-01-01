using System.Text.Json;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.UnitTests.TestData;

public static class ProductFactory
{
    public static Product Create(decimal basePrice = 199000)
    {
        return new Product("Essential Tee", "essential-tee", null, Guid.CreateVersion7(), null, basePrice, "VND", JsonDocument.Parse("{}"));
    }

    public static ProductVariant AddVariant(Product product, string sku = "TEE-M-BLACK", int stockQuantity = 10)
    {
        return product.AddVariant(sku, 199000, stockQuantity, JsonDocument.Parse("""{"size":"M","color":"Black"}"""));
    }

    public static void AddImages(Product product, int count)
    {
        for (var index = 0; index < count; index++)
        {
            product.AddImage($"products/{product.Id}/{index}.png", "image/png", 1024, DateTimeOffset.UtcNow);
        }
    }
}
