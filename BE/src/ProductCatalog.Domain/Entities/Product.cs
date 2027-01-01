using System.Text.Json;
using ProductCatalog.Domain.Common;
using ProductCatalog.Domain.Enums;
using ProductCatalog.Domain.Exceptions;

namespace ProductCatalog.Domain.Entities;

public class Product : AuditableEntity, ISoftDeletable
{
    public const int MaxImages = 10;

    private readonly List<ProductVariant> _variants = [];
    private readonly List<ProductImage> _images = [];

    private Product()
    {
    }

    public Product(string name, string slug, string? description, Guid categoryId, Guid? brandId, decimal basePrice, string currency, JsonDocument attributes)
    {
        Status = ProductStatus.Draft;
        UpdateDetails(name, slug, description, categoryId, brandId, basePrice, currency, attributes);
    }

    public string Name { get; private set; } = null!;

    public string Slug { get; private set; } = null!;

    public string? Description { get; private set; }

    public Guid CategoryId { get; private set; }

    public Category Category { get; private set; } = null!;

    public Guid? BrandId { get; private set; }

    public Brand? Brand { get; private set; }

    public ProductStatus Status { get; private set; }

    public decimal BasePrice { get; private set; }

    public string Currency { get; private set; } = null!;

    public JsonDocument Attributes { get; private set; } = null!;

    public bool IsDeleted { get; private set; }

    public DateTimeOffset? DeletedAt { get; private set; }

    public uint Version { get; private set; }

    public IReadOnlyCollection<ProductVariant> Variants => _variants.AsReadOnly();

    public IReadOnlyCollection<ProductImage> Images => _images.AsReadOnly();

    public void UpdateDetails(string name, string slug, string? description, Guid categoryId, Guid? brandId, decimal basePrice, string currency, JsonDocument attributes)
    {
        if (basePrice < 0)
        {
            throw new DomainException("product.negative_price", "Base price cannot be negative.");
        }

        Name = name;
        Slug = slug;
        Description = description;
        CategoryId = categoryId;
        BrandId = brandId;
        BasePrice = basePrice;
        Currency = currency;
        Attributes = attributes;
    }

    public void ChangeStatus(ProductStatus status)
    {
        if (Status == status)
        {
            return;
        }

        if (Status == ProductStatus.Archived && status == ProductStatus.Active)
        {
            throw new DomainException("product.invalid_status_transition", "An archived product must be moved back to draft before it can be activated.");
        }

        if (status == ProductStatus.Active && !HasActiveVariants())
        {
            throw new DomainException("product.no_variants", "A product needs at least one variant before it can be activated.");
        }

        Status = status;
    }

    public ProductVariant AddVariant(string sku, decimal price, int stockQuantity, JsonDocument options)
    {
        var variant = new ProductVariant(Id, sku, price, stockQuantity, options);
        _variants.Add(variant);
        return variant;
    }

    public void RemoveVariant(ProductVariant variant, DateTimeOffset timestamp)
    {
        if (variant.ProductId != Id)
        {
            throw new DomainException("variant.not_in_product", "The variant does not belong to this product.");
        }

        var remaining = _variants.Count(v => !v.IsDeleted && v.Id != variant.Id);
        if (Status == ProductStatus.Active && remaining == 0)
        {
            throw new DomainException("product.last_variant", "The last variant of an active product cannot be removed.");
        }

        variant.Delete(timestamp);
    }

    public ProductImage AddImage(string objectKey, string contentType, long sizeBytes, DateTimeOffset createdAt)
    {
        if (_images.Count >= MaxImages)
        {
            throw new DomainException("product.too_many_images", $"A product can have at most {MaxImages} images.");
        }

        var image = new ProductImage(Id, objectKey, contentType, sizeBytes, NextSortOrder(), createdAt);
        _images.Add(image);
        return image;
    }

    public ProductImage RemoveImage(Guid imageId)
    {
        var image = _images.Find(i => i.Id == imageId)
            ?? throw new DomainException("image.not_in_product", "The image does not belong to this product.");

        _images.Remove(image);

        var order = 0;
        foreach (var remaining in _images.OrderBy(i => i.SortOrder))
        {
            remaining.MoveTo(order++);
        }

        return image;
    }

    public void ReorderImages(IReadOnlyList<Guid> imageIds)
    {
        var sameSet = imageIds.Count == _images.Count
            && imageIds.Distinct().Count() == imageIds.Count
            && imageIds.All(id => _images.Exists(i => i.Id == id));

        if (!sameSet)
        {
            throw new DomainException("image.invalid_order", "The image order must contain every image of the product exactly once.");
        }

        for (var index = 0; index < imageIds.Count; index++)
        {
            _images.Single(i => i.Id == imageIds[index]).MoveTo(index);
        }
    }

    public void Delete(DateTimeOffset timestamp)
    {
        IsDeleted = true;
        DeletedAt = timestamp;

        foreach (var variant in _variants.Where(v => !v.IsDeleted))
        {
            variant.Delete(timestamp);
        }
    }

    private bool HasActiveVariants()
    {
        return _variants.Exists(v => !v.IsDeleted);
    }

    private int NextSortOrder()
    {
        return _images.Count == 0 ? 0 : _images.Max(i => i.SortOrder) + 1;
    }
}
