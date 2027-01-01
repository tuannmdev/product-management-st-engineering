using ProductCatalog.Domain.Common;

namespace ProductCatalog.Domain.Entities;

public class ProductImage : Entity
{
    private ProductImage()
    {
    }

    internal ProductImage(Guid productId, string objectKey, string contentType, long sizeBytes, int sortOrder, DateTimeOffset createdAt)
    {
        ProductId = productId;
        ObjectKey = objectKey;
        ContentType = contentType;
        SizeBytes = sizeBytes;
        SortOrder = sortOrder;
        CreatedAt = createdAt;
    }

    public Guid ProductId { get; private set; }

    public string ObjectKey { get; private set; } = null!;

    public string ContentType { get; private set; } = null!;

    public long SizeBytes { get; private set; }

    public int SortOrder { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    internal void MoveTo(int sortOrder)
    {
        SortOrder = sortOrder;
    }
}
