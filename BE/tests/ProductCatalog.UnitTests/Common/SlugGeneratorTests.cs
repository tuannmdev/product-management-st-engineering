using System.Text.RegularExpressions;
using ProductCatalog.Application.Common;

namespace ProductCatalog.UnitTests.Common;

public class SlugGeneratorTests
{
    [Theory]
    [InlineData("Essential Crew Neck Tee", "essential-crew-neck-tee")]
    [InlineData("Áo Thun Đen Cổ Tròn", "ao-thun-den-co-tron")]
    [InlineData("  Linen -- Midi   Dress!! ", "linen-midi-dress")]
    [InlineData("Quần jeans ống đứng 2027", "quan-jeans-ong-dung-2027")]
    public void Generate_ProducesUrlSafeSlug(string input, string expected)
    {
        var slug = SlugGenerator.Generate(input, 220);

        slug.Should().Be(expected);
        Regex.IsMatch(slug, SlugGenerator.Pattern).Should().BeTrue();
    }

    [Fact]
    public void Generate_TruncatesWithoutTrailingHyphen()
    {
        var slug = SlugGenerator.Generate("slim fit oxford shirt", 9);

        slug.Should().Be("slim-fit");
    }

    [Fact]
    public void Generate_WithOnlySymbols_ReturnsEmpty()
    {
        SlugGenerator.Generate("!!! ###", 50).Should().BeEmpty();
    }
}
