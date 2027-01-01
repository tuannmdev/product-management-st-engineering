using System.Text.Json;
using ProductCatalog.Domain.Enums;
using ProductCatalog.Domain.Exceptions;
using ProductCatalog.UnitTests.TestData;

namespace ProductCatalog.UnitTests.Domain;

public class ProductVariantRulesTests
{
    [Fact]
    public void AddVariant_WithNegativeStock_Throws()
    {
        var product = ProductFactory.Create();

        var act = () => ProductFactory.AddVariant(product, stockQuantity: -1);

        act.Should().Throw<DomainException>().Which.Code.Should().Be("variant.negative_stock");
    }

    [Fact]
    public void AddVariant_WithNegativePrice_Throws()
    {
        var product = ProductFactory.Create();

        var act = () => product.AddVariant("TEE-M", -1, 1, JsonDocument.Parse("{}"));

        act.Should().Throw<DomainException>().Which.Code.Should().Be("variant.negative_price");
    }

    [Fact]
    public void RemoveVariant_LastVariantOfActiveProduct_Throws()
    {
        var product = ProductFactory.Create();
        var variant = ProductFactory.AddVariant(product);
        product.ChangeStatus(ProductStatus.Active);

        var act = () => product.RemoveVariant(variant, DateTimeOffset.UtcNow);

        act.Should().Throw<DomainException>().Which.Code.Should().Be("product.last_variant");
        variant.IsDeleted.Should().BeFalse();
    }

    [Fact]
    public void RemoveVariant_FromActiveProductWithOtherVariants_SoftDeletes()
    {
        var product = ProductFactory.Create();
        var first = ProductFactory.AddVariant(product, "TEE-M");
        ProductFactory.AddVariant(product, "TEE-L");
        product.ChangeStatus(ProductStatus.Active);

        product.RemoveVariant(first, DateTimeOffset.UtcNow);

        first.IsDeleted.Should().BeTrue();
        first.DeletedAt.Should().NotBeNull();
    }

    [Fact]
    public void RemoveVariant_LastVariantOfDraftProduct_Succeeds()
    {
        var product = ProductFactory.Create();
        var variant = ProductFactory.AddVariant(product);

        product.RemoveVariant(variant, DateTimeOffset.UtcNow);

        variant.IsDeleted.Should().BeTrue();
    }

    [Fact]
    public void RemoveVariant_FromAnotherProduct_Throws()
    {
        var product = ProductFactory.Create();
        var otherVariant = ProductFactory.AddVariant(ProductFactory.Create());

        var act = () => product.RemoveVariant(otherVariant, DateTimeOffset.UtcNow);

        act.Should().Throw<DomainException>().Which.Code.Should().Be("variant.not_in_product");
    }

    [Fact]
    public void Delete_SoftDeletesProductAndVariants()
    {
        var product = ProductFactory.Create();
        var first = ProductFactory.AddVariant(product, "TEE-M");
        var second = ProductFactory.AddVariant(product, "TEE-L");
        var timestamp = DateTimeOffset.UtcNow;

        product.Delete(timestamp);

        product.IsDeleted.Should().BeTrue();
        product.DeletedAt.Should().Be(timestamp);
        first.IsDeleted.Should().BeTrue();
        second.IsDeleted.Should().BeTrue();
    }

    [Fact]
    public void UpdateDetails_WithNegativeBasePrice_Throws()
    {
        var product = ProductFactory.Create();

        var act = () => product.UpdateDetails("Tee", "tee", null, product.CategoryId, null, -1, "VND", JsonDocument.Parse("{}"));

        act.Should().Throw<DomainException>().Which.Code.Should().Be("product.negative_price");
    }
}
