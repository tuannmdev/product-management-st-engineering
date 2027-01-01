using System.Text.Json;
using ProductCatalog.Domain.Common;
using ProductCatalog.Domain.Exceptions;

namespace ProductCatalog.Domain.Entities;

public class ProductVariant : AuditableEntity, ISoftDeletable
{
    private ProductVariant()
    {
    }

    internal ProductVariant(Guid productId, string sku, decimal price, int stockQuantity, JsonDocument options)
    {
        if (stockQuantity < 0)
        {
            throw new DomainException("variant.negative_stock", "Stock quantity cannot be negative.");
        }

        ProductId = productId;
        StockQuantity = stockQuantity;
        Apply(sku, price, options);
    }

    public Guid ProductId { get; private set; }

    public Product Product { get; private set; } = null!;

    public string Sku { get; private set; } = null!;

    public decimal Price { get; private set; }

    public int StockQuantity { get; private set; }

    public JsonDocument Options { get; private set; } = null!;

    public bool IsDeleted { get; private set; }

    public DateTimeOffset? DeletedAt { get; private set; }

    public uint Version { get; private set; }

    public void Update(string sku, decimal price, JsonDocument options)
    {
        Apply(sku, price, options);
    }

    internal void Delete(DateTimeOffset timestamp)
    {
        IsDeleted = true;
        DeletedAt = timestamp;
    }

    private void Apply(string sku, decimal price, JsonDocument options)
    {
        if (price < 0)
        {
            throw new DomainException("variant.negative_price", "Price cannot be negative.");
        }

        Sku = sku;
        Price = price;
        Options = options;
    }
}
