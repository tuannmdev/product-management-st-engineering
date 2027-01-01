using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Application.Common;
using ProductCatalog.Application.Common.Exceptions;
using ProductCatalog.Application.Features.Categories;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Features.Products;

public class ProductVariantService(
    IAppDbContext dbContext,
    ICurrentUser currentUser,
    CategoryService categoryService,
    ProductCacheInvalidator cacheInvalidator,
    TimeProvider timeProvider)
{
    private const string ProductResource = "Product";
    private const string VariantResource = "Variant";

    public async Task<ProductVariantResponse> CreateAsync(Guid productId, CreateVariantRequest request, CancellationToken cancellationToken)
    {
        var product = await LoadProductAsync(productId, cancellationToken);
        var options = await NormalizeOptionsAsync(product, request.Options, cancellationToken);
        EnsureUniqueOptions(product, options, null);

        var variant = product.AddVariant(ProductService.NormalizeSku(request.Sku), request.Price, request.StockQuantity, JsonDocument.Parse(options));

        await dbContext.SaveChangesAsync(cancellationToken);
        await cacheInvalidator.InvalidateAsync(productId);

        return await LoadVariantAsync(productId, variant.Id, cancellationToken);
    }

    public async Task<ProductVariantResponse> UpdateAsync(Guid productId, Guid variantId, UpdateVariantRequest request, uint expectedVersion, CancellationToken cancellationToken)
    {
        var product = await LoadProductAsync(productId, cancellationToken);
        var variant = FindVariant(product, variantId);

        dbContext.EnsureVersion(variant, variant.Version, expectedVersion);

        var options = await NormalizeOptionsAsync(product, request.Options, cancellationToken);
        EnsureUniqueOptions(product, options, variantId);

        variant.Update(ProductService.NormalizeSku(request.Sku), request.Price, JsonDocument.Parse(options));

        await dbContext.SaveChangesAsync(cancellationToken);
        await cacheInvalidator.InvalidateAsync(productId);

        return await LoadVariantAsync(productId, variantId, cancellationToken);
    }

    public async Task DeleteAsync(Guid productId, Guid variantId, uint expectedVersion, CancellationToken cancellationToken)
    {
        var product = await LoadProductAsync(productId, cancellationToken);
        var variant = FindVariant(product, variantId);

        dbContext.EnsureVersion(variant, variant.Version, expectedVersion);
        product.RemoveVariant(variant, timeProvider.GetUtcNow());

        await dbContext.SaveChangesAsync(cancellationToken);
        await cacheInvalidator.InvalidateAsync(productId);
    }

    public async Task<ProductVariantResponse> AdjustStockAsync(Guid productId, Guid variantId, AdjustStockRequest request, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var userId = currentUser.UserId;

        var affected = await dbContext.ProductVariants
            .Where(v => v.Id == variantId && v.ProductId == productId && v.StockQuantity + request.Delta >= 0)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(v => v.StockQuantity, v => v.StockQuantity + request.Delta)
                    .SetProperty(v => v.UpdatedAt, now)
                    .SetProperty(v => v.UpdatedBy, userId),
                cancellationToken);

        if (affected == 0)
        {
            var exists = await dbContext.ProductVariants.AnyAsync(v => v.Id == variantId && v.ProductId == productId, cancellationToken);
            if (!exists)
            {
                throw new NotFoundException(VariantResource, variantId);
            }

            throw new ConflictException("variant.insufficient_stock", "The adjustment would make the stock quantity negative.");
        }

        await cacheInvalidator.InvalidateAsync(productId);

        return await LoadVariantAsync(productId, variantId, cancellationToken);
    }

    private async Task<Product> LoadProductAsync(Guid productId, CancellationToken cancellationToken)
    {
        return await dbContext.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == productId, cancellationToken)
            ?? throw new NotFoundException(ProductResource, productId);
    }

    private static ProductVariant FindVariant(Product product, Guid variantId)
    {
        return product.Variants.FirstOrDefault(v => v.Id == variantId && !v.IsDeleted)
            ?? throw new NotFoundException(VariantResource, variantId);
    }

    private async Task<string> NormalizeOptionsAsync(Product product, Dictionary<string, JsonElement>? options, CancellationToken cancellationToken)
    {
        var schema = await categoryService.GetAttributesAsync(product.CategoryId, cancellationToken);
        var errors = new ValidationErrors();
        var normalized = AttributeSchemaValidator.NormalizeOptions(schema, options, "options", errors);
        errors.ThrowIfAny();
        return normalized;
    }

    private static void EnsureUniqueOptions(Product product, string options, Guid? excludedVariantId)
    {
        var duplicate = product.Variants
            .Where(v => !v.IsDeleted && v.Id != excludedVariantId)
            .Any(v => JsonCanonicalizer.Canonicalize(v.Options) == options);

        if (duplicate)
        {
            throw new ConflictException("variant.duplicate_options", "Another variant of this product already has the same options.");
        }
    }

    private async Task<ProductVariantResponse> LoadVariantAsync(Guid productId, Guid variantId, CancellationToken cancellationToken)
    {
        var variant = await dbContext.ProductVariants
            .AsNoTracking()
            .FirstOrDefaultAsync(v => v.Id == variantId && v.ProductId == productId, cancellationToken)
            ?? throw new NotFoundException(VariantResource, variantId);

        return variant.ToResponse();
    }
}
