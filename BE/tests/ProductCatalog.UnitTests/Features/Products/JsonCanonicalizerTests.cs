using System.Text.Json;
using ProductCatalog.Application.Features.Products;

namespace ProductCatalog.UnitTests.Features.Products;

public class JsonCanonicalizerTests
{
    [Fact]
    public void Canonicalize_IsIndependentOfKeyOrder()
    {
        var first = JsonCanonicalizer.Canonicalize(JsonDocument.Parse("""{"size":"M","color":"Black"}"""));
        var second = JsonCanonicalizer.Canonicalize(JsonDocument.Parse("""{ "color": "Black", "size": "M" }"""));

        first.Should().Be(second).And.Be("""{"color":"Black","size":"M"}""");
    }

    [Fact]
    public void ToDictionary_ReturnsTopLevelProperties()
    {
        var values = JsonCanonicalizer.ToDictionary(JsonDocument.Parse("""{"material":"Cotton","weight_grams":620}"""));

        values.Keys.Should().BeEquivalentTo("material", "weight_grams");
        values["weight_grams"].GetInt32().Should().Be(620);
    }
}
