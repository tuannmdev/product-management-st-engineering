namespace ProductCatalog.Application.Features.Products.Images;

public sealed class ImageFormat
{
    public static readonly ImageFormat Jpeg = new("image/jpeg", ".jpg", ["image/jpeg", "image/jpg", "image/pjpeg"]);

    public static readonly ImageFormat Png = new("image/png", ".png", ["image/png"]);

    public static readonly ImageFormat WebP = new("image/webp", ".webp", ["image/webp"]);

    private readonly IReadOnlyList<string> _acceptedContentTypes;

    private ImageFormat(string contentType, string extension, IReadOnlyList<string> acceptedContentTypes)
    {
        ContentType = contentType;
        Extension = extension;
        _acceptedContentTypes = acceptedContentTypes;
    }

    public string ContentType { get; }

    public string Extension { get; }

    public bool Accepts(string declaredContentType)
    {
        return _acceptedContentTypes.Contains(declaredContentType.Trim().ToLowerInvariant());
    }
}
