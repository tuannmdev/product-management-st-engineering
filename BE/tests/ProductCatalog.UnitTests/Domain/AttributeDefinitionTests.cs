using ProductCatalog.Domain.Entities;
using ProductCatalog.Domain.Enums;
using ProductCatalog.Domain.Exceptions;

namespace ProductCatalog.UnitTests.Domain;

public class AttributeDefinitionTests
{
    [Fact]
    public void Enum_WithoutAllowedValues_Throws()
    {
        var act = () => new AttributeDefinition("size", "Size", AttributeDataType.Enum, [], false);

        act.Should().Throw<DomainException>().Which.Code.Should().Be("attribute.allowed_values_required");
    }

    [Fact]
    public void VariantAxis_ForNonEnum_Throws()
    {
        var act = () => new AttributeDefinition("weight", "Weight", AttributeDataType.Number, null, true);

        act.Should().Throw<DomainException>().Which.Code.Should().Be("attribute.variant_axis_requires_enum");
    }

    [Fact]
    public void Enum_NormalizesAllowedValues()
    {
        var definition = new AttributeDefinition("size", "Size", AttributeDataType.Enum, [" S ", "M", "m", "", "L"], true);

        definition.AllowedValues.Should().Equal("S", "M", "L");
    }

    [Fact]
    public void NonEnum_IgnoresAllowedValues()
    {
        var definition = new AttributeDefinition("care", "Care", AttributeDataType.Text, ["ignored"], false);

        definition.AllowedValues.Should().BeEmpty();
    }
}
