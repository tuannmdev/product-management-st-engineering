using ProductCatalog.Application.Common;
using ProductCatalog.Application.Common.Exceptions;
using ProductCatalog.Application.Features.Products;
using ProductCatalog.Domain.Enums;
using ProductCatalog.UnitTests.TestData;

namespace ProductCatalog.UnitTests.Features.Products;

public class AttributeSchemaValidatorTests
{
    private readonly ValidationErrors _errors = new();

    [Fact]
    public void NormalizeAttributes_ValidValues_ReturnsCanonicalSortedJson()
    {
        var values = JsonValues.Parse("""{"weight_grams":180,"material":"cotton","is_sustainable":true,"care_instructions":"  Wash cold  "}""");

        var json = AttributeSchemaValidator.NormalizeAttributes(CategorySchemaFactory.TShirts(), values, "attributes", _errors);

        _errors.HasErrors.Should().BeFalse();
        json.Should().Be("""{"care_instructions":"Wash cold","is_sustainable":true,"material":"Cotton","weight_grams":180}""");
    }

    [Fact]
    public void NormalizeAttributes_MissingRequired_AddsError()
    {
        AttributeSchemaValidator.NormalizeAttributes(CategorySchemaFactory.TShirts(), JsonValues.Parse("{}"), "attributes", _errors);

        ErrorsOf().Should().ContainKey("attributes.material");
    }

    [Fact]
    public void NormalizeAttributes_NullRequiredValue_CountsAsMissing()
    {
        AttributeSchemaValidator.NormalizeAttributes(CategorySchemaFactory.TShirts(), JsonValues.Parse("""{"material":null}"""), "attributes", _errors);

        ErrorsOf().Should().ContainKey("attributes.material");
    }

    [Fact]
    public void NormalizeAttributes_UnknownAttribute_AddsError()
    {
        AttributeSchemaValidator.NormalizeAttributes(CategorySchemaFactory.TShirts(), JsonValues.Parse("""{"material":"Cotton","heel_height":5}"""), "attributes", _errors);

        ErrorsOf().Should().ContainKey("attributes.heel_height");
    }

    [Fact]
    public void NormalizeAttributes_VariantAxisAsProductAttribute_AddsError()
    {
        AttributeSchemaValidator.NormalizeAttributes(CategorySchemaFactory.TShirts(), JsonValues.Parse("""{"material":"Cotton","size":"M"}"""), "attributes", _errors);

        ErrorsOf().Should().ContainKey("attributes.size");
    }

    [Theory]
    [InlineData("""{"material":"Wool"}""", "attributes.material")]
    [InlineData("""{"material":"Cotton","weight_grams":"heavy"}""", "attributes.weight_grams")]
    [InlineData("""{"material":"Cotton","is_sustainable":"yes"}""", "attributes.is_sustainable")]
    [InlineData("""{"material":"Cotton","care_instructions":"   "}""", "attributes.care_instructions")]
    [InlineData("""{"material":"Cotton","care_instructions":42}""", "attributes.care_instructions")]
    public void NormalizeAttributes_InvalidValue_AddsFieldError(string json, string expectedField)
    {
        AttributeSchemaValidator.NormalizeAttributes(CategorySchemaFactory.TShirts(), JsonValues.Parse(json), "attributes", _errors);

        ErrorsOf().Should().ContainKey(expectedField);
    }

    [Fact]
    public void NormalizeAttributes_TextLongerThanLimit_AddsError()
    {
        var longText = new string('a', 501);

        AttributeSchemaValidator.NormalizeAttributes(CategorySchemaFactory.TShirts(), JsonValues.Parse($$"""{"material":"Cotton","care_instructions":"{{longText}}"}"""), "attributes", _errors);

        ErrorsOf().Should().ContainKey("attributes.care_instructions");
    }

    [Fact]
    public void NormalizeOptions_RequiresEveryVariantAxis()
    {
        AttributeSchemaValidator.NormalizeOptions(CategorySchemaFactory.TShirts(), JsonValues.Parse("""{"size":"M"}"""), "variants[0].options", _errors);

        ErrorsOf().Should().ContainKey("variants[0].options.color");
    }

    [Fact]
    public void NormalizeOptions_ValidOptions_ReturnsCanonicalJson()
    {
        var json = AttributeSchemaValidator.NormalizeOptions(CategorySchemaFactory.TShirts(), JsonValues.Parse("""{"size":"m","color":"black"}"""), "variants[0].options", _errors);

        _errors.HasErrors.Should().BeFalse();
        json.Should().Be("""{"color":"Black","size":"M"}""");
    }

    [Fact]
    public void NormalizeOptions_DescriptiveAttribute_AddsError()
    {
        AttributeSchemaValidator.NormalizeOptions(CategorySchemaFactory.TShirts(), JsonValues.Parse("""{"size":"M","color":"Black","material":"Cotton"}"""), "variants[0].options", _errors);

        ErrorsOf().Should().ContainKey("variants[0].options.material");
    }

    [Theory]
    [InlineData(AttributeDataType.Number, "12.5", "12.5")]
    [InlineData(AttributeDataType.Boolean, "TRUE", "true")]
    [InlineData(AttributeDataType.Text, " cotton blend ", "\"cotton blend\"")]
    public void ParseFilterValue_ConvertsToTypedJson(AttributeDataType dataType, string raw, string expectedJson)
    {
        var node = AttributeSchemaValidator.ParseFilterValue(CategorySchemaFactory.Definition(dataType), raw);

        node!.ToJsonString().Should().Be(expectedJson);
    }

    [Fact]
    public void ParseFilterValue_EnumMatchesAllowedValueCaseInsensitively()
    {
        var node = AttributeSchemaValidator.ParseFilterValue(CategorySchemaFactory.Definition(AttributeDataType.Enum, "Cotton", "Linen"), "linen");

        node!.GetValue<string>().Should().Be("Linen");
    }

    [Theory]
    [InlineData(AttributeDataType.Number, "abc")]
    [InlineData(AttributeDataType.Boolean, "maybe")]
    [InlineData(AttributeDataType.Enum, "Wool")]
    [InlineData(AttributeDataType.Text, "  ")]
    public void ParseFilterValue_InvalidValue_ReturnsNull(AttributeDataType dataType, string raw)
    {
        AttributeSchemaValidator.ParseFilterValue(CategorySchemaFactory.Definition(dataType, "Cotton"), raw).Should().BeNull();
    }

    private IReadOnlyDictionary<string, string[]> ErrorsOf()
    {
        var act = () => _errors.ThrowIfAny();
        return act.Should().Throw<RequestValidationException>().Which.Errors;
    }
}
