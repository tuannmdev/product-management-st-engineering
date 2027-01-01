using ProductCatalog.Application.Features.AttributeDefinitions;
using ProductCatalog.Application.Features.Categories;
using ProductCatalog.Domain.Enums;

namespace ProductCatalog.UnitTests.TestData;

public static class CategorySchemaFactory
{
    public static IReadOnlyList<CategoryAttributeResponse> TShirts()
    {
        return
        [
            Attribute("size", "Size", AttributeDataType.Enum, ["S", "M", "L"], isVariantAxis: true),
            Attribute("color", "Color", AttributeDataType.Enum, ["Black", "White"], isVariantAxis: true),
            Attribute("material", "Material", AttributeDataType.Enum, ["Cotton", "Linen"], isRequired: true),
            Attribute("care_instructions", "Care instructions", AttributeDataType.Text),
            Attribute("is_sustainable", "Sustainable material", AttributeDataType.Boolean),
            Attribute("weight_grams", "Weight (grams)", AttributeDataType.Number)
        ];
    }

    public static AttributeDefinitionResponse Definition(AttributeDataType dataType, params string[] allowedValues)
    {
        return new AttributeDefinitionResponse
        {
            Id = Guid.CreateVersion7(),
            Code = "attribute",
            Name = "Attribute",
            DataType = dataType,
            AllowedValues = allowedValues
        };
    }

    private static CategoryAttributeResponse Attribute(string code, string name, AttributeDataType dataType, string[]? allowedValues = null, bool isVariantAxis = false, bool isRequired = false)
    {
        return new CategoryAttributeResponse
        {
            AttributeDefinitionId = Guid.CreateVersion7(),
            Code = code,
            Name = name,
            DataType = dataType,
            AllowedValues = allowedValues ?? [],
            IsVariantAxis = isVariantAxis,
            IsRequired = isRequired
        };
    }
}
