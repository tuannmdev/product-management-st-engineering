using ProductCatalog.Application.Features.Products;
using ProductCatalog.UnitTests.TestData;

namespace ProductCatalog.UnitTests.Features.Products;

public class CreateProductRequestValidatorTests
{
    private readonly CreateProductRequestValidator _validator = new();

    [Fact]
    public void ValidRequest_Passes()
    {
        _validator.Validate(ProductRequests.ValidCreate()).IsValid.Should().BeTrue();
    }

    [Fact]
    public void DuplicateSkus_IgnoringCase_Fail()
    {
        var request = ProductRequests.ValidCreate();
        request.Variants.Add(ProductRequests.Variant(" tee-m-black "));

        var result = _validator.Validate(request);

        result.Errors.Should().Contain(e => e.PropertyName == "Variants" && e.ErrorMessage.Contains("unique SKU"));
    }

    [Fact]
    public void TooManyVariants_Fail()
    {
        var request = ProductRequests.ValidCreate();
        request.Variants.Clear();
        request.Variants.AddRange(Enumerable.Range(0, ProductRules.MaxVariantsPerRequest + 1).Select(i => ProductRequests.Variant($"SKU-{i}")));

        _validator.Validate(request).Errors.Should().Contain(e => e.PropertyName == "Variants");
    }

    [Theory]
    [InlineData("Bad Slug")]
    [InlineData("double--hyphen")]
    [InlineData("-leading")]
    [InlineData("UPPER")]
    public void InvalidSlug_Fails(string slug)
    {
        var request = With(r => new CreateProductRequest
        {
            Name = r.Name,
            Slug = slug,
            CategoryId = r.CategoryId,
            BasePrice = r.BasePrice,
            Variants = r.Variants
        });

        _validator.Validate(request).Errors.Should().Contain(e => e.PropertyName == "Slug");
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(1_000_000_000_001)]
    [InlineData(10.123)]
    public void InvalidBasePrice_Fails(decimal basePrice)
    {
        var request = With(r => new CreateProductRequest
        {
            Name = r.Name,
            CategoryId = r.CategoryId,
            BasePrice = basePrice,
            Variants = r.Variants
        });

        _validator.Validate(request).Errors.Should().Contain(e => e.PropertyName == "BasePrice");
    }

    [Theory]
    [InlineData("VN")]
    [InlineData("VND1")]
    [InlineData("12A")]
    public void InvalidCurrency_Fails(string currency)
    {
        var request = With(r => new CreateProductRequest
        {
            Name = r.Name,
            CategoryId = r.CategoryId,
            BasePrice = r.BasePrice,
            Currency = currency,
            Variants = r.Variants
        });

        _validator.Validate(request).Errors.Should().Contain(e => e.PropertyName == "Currency");
    }

    [Fact]
    public void MissingNameAndCategory_Fail()
    {
        var request = new CreateProductRequest { BasePrice = 1 };

        var properties = _validator.Validate(request).Errors.Select(e => e.PropertyName).ToList();

        properties.Should().Contain(["Name", "CategoryId"]);
    }

    [Theory]
    [InlineData("-TEE")]
    [InlineData("TEE M")]
    [InlineData("")]
    public void InvalidVariantSku_Fails(string sku)
    {
        var request = ProductRequests.ValidCreate();
        request.Variants[0] = ProductRequests.Variant(sku);

        _validator.Validate(request).Errors.Should().Contain(e => e.PropertyName == "Variants[0].Sku");
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(1_000_001)]
    public void InvalidVariantStock_Fails(int stockQuantity)
    {
        var request = ProductRequests.ValidCreate();
        request.Variants[0] = ProductRequests.Variant("TEE-M", stockQuantity: stockQuantity);

        _validator.Validate(request).Errors.Should().Contain(e => e.PropertyName == "Variants[0].StockQuantity");
    }

    private static CreateProductRequest With(Func<CreateProductRequest, CreateProductRequest> change)
    {
        return change(ProductRequests.ValidCreate());
    }
}
