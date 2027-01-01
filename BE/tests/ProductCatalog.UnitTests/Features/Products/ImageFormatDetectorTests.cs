using System.Text;
using ProductCatalog.Application.Features.Products.Images;

namespace ProductCatalog.UnitTests.Features.Products;

public class ImageFormatDetectorTests
{
    [Fact]
    public void Detect_Jpeg()
    {
        ImageFormatDetector.Detect([0xFF, 0xD8, 0xFF, 0xE0, 0x00]).Should().BeSameAs(ImageFormat.Jpeg);
    }

    [Fact]
    public void Detect_Png()
    {
        ImageFormatDetector.Detect([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00]).Should().BeSameAs(ImageFormat.Png);
    }

    [Fact]
    public void Detect_WebP()
    {
        var header = Encoding.ASCII.GetBytes("RIFF\0\0\0\0WEBPVP8 ");

        ImageFormatDetector.Detect(header).Should().BeSameAs(ImageFormat.WebP);
    }

    [Theory]
    [InlineData("GIF89a")]
    [InlineData("hello world")]
    [InlineData("")]
    [InlineData("RIFF\0\0\0\0WAVE")]
    public void Detect_UnsupportedContent_ReturnsNull(string content)
    {
        ImageFormatDetector.Detect(Encoding.ASCII.GetBytes(content)).Should().BeNull();
    }

    [Theory]
    [InlineData("image/jpeg", true)]
    [InlineData("IMAGE/JPG", true)]
    [InlineData("image/png", false)]
    public void Jpeg_AcceptsDeclaredContentType(string declared, bool expected)
    {
        ImageFormat.Jpeg.Accepts(declared).Should().Be(expected);
    }
}
