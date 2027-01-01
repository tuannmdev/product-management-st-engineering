using ProductCatalog.Application.Features.Products;

namespace ProductCatalog.UnitTests.Features.Products;

public class ProductListQueryValidatorTests
{
    private readonly ProductListQueryValidator _validator = new();

    [Fact]
    public void Defaults_Pass()
    {
        _validator.Validate(new ProductListQuery()).IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData(0)]
    [InlineData(101)]
    public void PageSizeOutOfRange_Fails(int pageSize)
    {
        _validator.Validate(new ProductListQuery { PageSize = pageSize }).Errors.Should().Contain(e => e.PropertyName == "PageSize");
    }

    [Fact]
    public void PageBelowOne_Fails()
    {
        _validator.Validate(new ProductListQuery { Page = 0 }).Errors.Should().Contain(e => e.PropertyName == "Page");
    }

    [Theory]
    [InlineData("-name", true)]
    [InlineData("price", true)]
    [InlineData("stock", false)]
    [InlineData("name desc", false)]
    public void Sort_MustBeSupported(string sort, bool expectedValid)
    {
        _validator.Validate(new ProductListQuery { Sort = sort }).IsValid.Should().Be(expectedValid);
    }

    [Fact]
    public void MaxPriceBelowMinPrice_Fails()
    {
        _validator.Validate(new ProductListQuery { MinPrice = 500, MaxPrice = 100 }).Errors.Should().Contain(e => e.PropertyName == "MaxPrice");
    }

    [Fact]
    public void TooManyAttributeFilters_Fail()
    {
        var filters = Enumerable.Range(0, ProductRules.MaxAttributeFilters + 1).ToDictionary(i => $"attr_{i}", _ => "x");

        _validator.Validate(new ProductListQuery { Attributes = filters }).Errors.Should().Contain(e => e.PropertyName == "Attributes");
    }
}
