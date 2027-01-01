using ProductCatalog.Application.Features.Products;

namespace ProductCatalog.UnitTests.TestData;

public static class ProductRequests
{
    public static CreateProductRequest ValidCreate()
    {
        return new CreateProductRequest
        {
            Name = "Essential Tee",
            CategoryId = Guid.CreateVersion7(),
            BasePrice = 199000,
            Currency = "VND",
            Attributes = JsonValues.Parse("""{"material":"Cotton"}"""),
            Variants = [Variant("TEE-M-BLACK")]
        };
    }

    public static CreateVariantRequest Variant(string sku, decimal price = 199000, int stockQuantity = 10)
    {
        return new CreateVariantRequest
        {
            Sku = sku,
            Price = price,
            StockQuantity = stockQuantity,
            Options = JsonValues.Parse("""{"size":"M","color":"Black"}""")
        };
    }
}
