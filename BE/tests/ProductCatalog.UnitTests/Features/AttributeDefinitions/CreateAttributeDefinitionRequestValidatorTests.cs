using ProductCatalog.Application.Features.AttributeDefinitions;
using ProductCatalog.Domain.Enums;

namespace ProductCatalog.UnitTests.Features.AttributeDefinitions;

public class CreateAttributeDefinitionRequestValidatorTests
{
    private readonly CreateAttributeDefinitionRequestValidator _validator = new();

    [Fact]
    public void ValidEnumAxis_Passes()
    {
        var request = new CreateAttributeDefinitionRequest
        {
            Code = "size",
            Name = "Size",
            DataType = AttributeDataType.Enum,
            AllowedValues = ["S", "M"],
            IsVariantAxis = true
        };

        _validator.Validate(request).IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData("Size")]
    [InlineData("1size")]
    [InlineData("s")]
    [InlineData("shoe-size")]
    public void InvalidCode_Fails(string code)
    {
        var request = new CreateAttributeDefinitionRequest { Code = code, Name = "Size", DataType = AttributeDataType.Text };

        _validator.Validate(request).Errors.Should().Contain(e => e.PropertyName == "Code");
    }

    [Fact]
    public void EnumWithoutAllowedValues_Fails()
    {
        var request = new CreateAttributeDefinitionRequest { Code = "size", Name = "Size", DataType = AttributeDataType.Enum };

        _validator.Validate(request).Errors.Should().Contain(e => e.PropertyName == "AllowedValues");
    }

    [Fact]
    public void VariantAxisForNonEnum_Fails()
    {
        var request = new CreateAttributeDefinitionRequest { Code = "weight", Name = "Weight", DataType = AttributeDataType.Number, IsVariantAxis = true };

        _validator.Validate(request).Errors.Should().Contain(e => e.PropertyName == "IsVariantAxis");
    }

    [Fact]
    public void MissingDataType_Fails()
    {
        var request = new CreateAttributeDefinitionRequest { Code = "weight", Name = "Weight" };

        _validator.Validate(request).Errors.Should().Contain(e => e.PropertyName == "DataType");
    }
}
