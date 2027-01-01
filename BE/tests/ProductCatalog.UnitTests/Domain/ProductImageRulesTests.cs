using ProductCatalog.Domain.Entities;
using ProductCatalog.Domain.Exceptions;
using ProductCatalog.UnitTests.TestData;

namespace ProductCatalog.UnitTests.Domain;

public class ProductImageRulesTests
{
    [Fact]
    public void AddImage_AssignsIncreasingSortOrder()
    {
        var product = ProductFactory.Create();

        ProductFactory.AddImages(product, 3);

        product.Images.Select(i => i.SortOrder).Should().Equal(0, 1, 2);
    }

    [Fact]
    public void AddImage_BeyondLimit_Throws()
    {
        var product = ProductFactory.Create();
        ProductFactory.AddImages(product, Product.MaxImages);

        var act = () => ProductFactory.AddImages(product, 1);

        act.Should().Throw<DomainException>().Which.Code.Should().Be("product.too_many_images");
    }

    [Fact]
    public void RemoveImage_CompactsSortOrder()
    {
        var product = ProductFactory.Create();
        ProductFactory.AddImages(product, 3);
        var middle = product.Images.Single(i => i.SortOrder == 1);

        product.RemoveImage(middle.Id);

        product.Images.Should().HaveCount(2);
        product.Images.OrderBy(i => i.SortOrder).Select(i => i.SortOrder).Should().Equal(0, 1);
    }

    [Fact]
    public void RemoveImage_UnknownImage_Throws()
    {
        var product = ProductFactory.Create();

        var act = () => product.RemoveImage(Guid.CreateVersion7());

        act.Should().Throw<DomainException>().Which.Code.Should().Be("image.not_in_product");
    }

    [Fact]
    public void ReorderImages_AppliesRequestedOrder()
    {
        var product = ProductFactory.Create();
        ProductFactory.AddImages(product, 3);
        var reversed = product.Images.OrderByDescending(i => i.SortOrder).Select(i => i.Id).ToList();

        product.ReorderImages(reversed);

        product.Images.OrderBy(i => i.SortOrder).Select(i => i.Id).Should().Equal(reversed);
    }

    [Fact]
    public void ReorderImages_WithMissingImage_Throws()
    {
        var product = ProductFactory.Create();
        ProductFactory.AddImages(product, 3);
        var partial = product.Images.Take(2).Select(i => i.Id).ToList();

        var act = () => product.ReorderImages(partial);

        act.Should().Throw<DomainException>().Which.Code.Should().Be("image.invalid_order");
    }

    [Fact]
    public void ReorderImages_WithDuplicateImage_Throws()
    {
        var product = ProductFactory.Create();
        ProductFactory.AddImages(product, 2);
        var first = product.Images.First().Id;

        var act = () => product.ReorderImages([first, first]);

        act.Should().Throw<DomainException>().Which.Code.Should().Be("image.invalid_order");
    }
}
