using ProductCatalog.Domain.Enums;
using ProductCatalog.Domain.Exceptions;
using ProductCatalog.UnitTests.TestData;

namespace ProductCatalog.UnitTests.Domain;

public class ProductStatusTests
{
    [Fact]
    public void NewProduct_StartsAsDraft()
    {
        var product = ProductFactory.Create();

        product.Status.Should().Be(ProductStatus.Draft);
    }

    [Fact]
    public void Activate_WithoutVariants_Throws()
    {
        var product = ProductFactory.Create();

        var act = () => product.ChangeStatus(ProductStatus.Active);

        act.Should().Throw<DomainException>().Which.Code.Should().Be("product.no_variants");
    }

    [Fact]
    public void Activate_WithVariant_Succeeds()
    {
        var product = ProductFactory.Create();
        ProductFactory.AddVariant(product);

        product.ChangeStatus(ProductStatus.Active);

        product.Status.Should().Be(ProductStatus.Active);
    }

    [Fact]
    public void Activate_FromArchived_Throws()
    {
        var product = ProductFactory.Create();
        ProductFactory.AddVariant(product);
        product.ChangeStatus(ProductStatus.Archived);

        var act = () => product.ChangeStatus(ProductStatus.Active);

        act.Should().Throw<DomainException>().Which.Code.Should().Be("product.invalid_status_transition");
    }

    [Fact]
    public void MoveToDraft_FromArchived_Succeeds()
    {
        var product = ProductFactory.Create();
        product.ChangeStatus(ProductStatus.Archived);

        product.ChangeStatus(ProductStatus.Draft);

        product.Status.Should().Be(ProductStatus.Draft);
    }

    [Fact]
    public void Activate_WhenOnlyVariantIsDeleted_Throws()
    {
        var product = ProductFactory.Create();
        var variant = ProductFactory.AddVariant(product);
        product.RemoveVariant(variant, DateTimeOffset.UtcNow);

        var act = () => product.ChangeStatus(ProductStatus.Active);

        act.Should().Throw<DomainException>().Which.Code.Should().Be("product.no_variants");
    }
}
