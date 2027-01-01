using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Application.Common;
using ProductCatalog.Application.Common.Caching;
using ProductCatalog.Application.Common.Exceptions;
using ProductCatalog.Application.Features.AttributeDefinitions;
using ProductCatalog.Application.Features.Categories;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Features.Products;

public class ProductService(
    IAppDbContext dbContext,
    ICacheService cache,
    IFileStorage fileStorage,
    CategoryService categoryService,
    AttributeDefinitionService attributeDefinitionService,
    IProductQueryFilters queryFilters,
    ProductCacheInvalidator cacheInvalidator,
    TimeProvider timeProvider)
{
    private const string Resource = "Product";

    private static readonly JsonSerializerOptions HashSerializerOptions = new(JsonSerializerDefaults.Web);

    public async Task<PagedResult<ProductListItemResponse>> ListAsync(ProductListQuery query, CancellationToken cancellationToken)
    {
        var listVersion = await cache.GetVersionAsync(CacheKeys.ProductListGroup, cancellationToken);
        var catalogVersion = await cache.GetVersionAsync(CacheKeys.CatalogGroup, cancellationToken);
        var key = CacheKeys.ProductList(listVersion, catalogVersion, ComputeQueryHash(query));

        return await cache.GetOrCreateAsync(key, token => QueryListAsync(query, token), CacheDurations.ProductList, cancellationToken);
    }

    public async Task<ProductDetailsResponse> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var catalogVersion = await cache.GetVersionAsync(CacheKeys.CatalogGroup, cancellationToken);

        return await cache.GetOrCreateAsync(
            CacheKeys.Product(catalogVersion, id),
            token => LoadDetailsAsync(id, token),
            CacheDurations.ProductDetails,
            cancellationToken);
    }

    public async Task<ProductDetailsResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken)
    {
        var id = await dbContext.Products
            .Where(p => p.Slug == slug)
            .Select(p => (Guid?)p.Id)
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException(Resource, slug);

        return await GetAsync(id, cancellationToken);
    }

    public async Task<ProductDetailsResponse> CreateAsync(CreateProductRequest request, CancellationToken cancellationToken)
    {
        var errors = new ValidationErrors();
        await ValidateReferencesAsync(request.CategoryId, request.BrandId, errors, cancellationToken);
        errors.ThrowIfAny();

        var schema = await categoryService.GetAttributesAsync(request.CategoryId, cancellationToken);
        var attributes = AttributeSchemaValidator.NormalizeAttributes(schema, request.Attributes, "attributes", errors);

        var variantOptions = new List<string>(request.Variants.Count);
        for (var index = 0; index < request.Variants.Count; index++)
        {
            var options = AttributeSchemaValidator.NormalizeOptions(schema, request.Variants[index].Options, $"variants[{index}].options", errors);
            if (variantOptions.Contains(options))
            {
                errors.Add($"variants[{index}].options", "Another variant in this request has the same options.");
            }

            variantOptions.Add(options);
        }

        errors.ThrowIfAny();

        var product = new Product(
            request.Name.Trim(),
            await ResolveSlugAsync(request.Slug, request.Name, cancellationToken),
            NormalizeDescription(request.Description),
            request.CategoryId,
            request.BrandId,
            request.BasePrice,
            NormalizeCurrency(request.Currency),
            JsonDocument.Parse(attributes));

        for (var index = 0; index < request.Variants.Count; index++)
        {
            var variant = request.Variants[index];
            product.AddVariant(NormalizeSku(variant.Sku), variant.Price, variant.StockQuantity, JsonDocument.Parse(variantOptions[index]));
        }

        if (request.Status is { } status)
        {
            product.ChangeStatus(status);
        }

        dbContext.Products.Add(product);
        await dbContext.SaveChangesAsync(cancellationToken);
        await cacheInvalidator.InvalidateAsync(product.Id);

        return await LoadDetailsAsync(product.Id, cancellationToken);
    }

    public async Task<ProductDetailsResponse> UpdateAsync(Guid id, UpdateProductRequest request, uint expectedVersion, CancellationToken cancellationToken)
    {
        var product = await dbContext.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        dbContext.EnsureVersion(product, product.Version, expectedVersion);

        var errors = new ValidationErrors();
        await ValidateReferencesAsync(request.CategoryId, request.BrandId, errors, cancellationToken);
        errors.ThrowIfAny();

        var schema = await categoryService.GetAttributesAsync(request.CategoryId, cancellationToken);
        var attributes = AttributeSchemaValidator.NormalizeAttributes(schema, request.Attributes, "attributes", errors);
        errors.ThrowIfAny();

        if (request.CategoryId != product.CategoryId)
        {
            EnsureVariantsMatchSchema(product, schema);
        }

        var slug = request.Slug ?? product.Slug;

        product.UpdateDetails(
            request.Name.Trim(),
            slug,
            NormalizeDescription(request.Description),
            request.CategoryId,
            request.BrandId,
            request.BasePrice,
            NormalizeCurrency(request.Currency),
            JsonDocument.Parse(attributes));

        await dbContext.SaveChangesAsync(cancellationToken);
        await cacheInvalidator.InvalidateAsync(id);

        return await LoadDetailsAsync(id, cancellationToken);
    }

    public async Task<ProductDetailsResponse> ChangeStatusAsync(Guid id, ChangeProductStatusRequest request, uint expectedVersion, CancellationToken cancellationToken)
    {
        var product = await dbContext.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        dbContext.EnsureVersion(product, product.Version, expectedVersion);
        product.ChangeStatus(request.Status!.Value);

        await dbContext.SaveChangesAsync(cancellationToken);
        await cacheInvalidator.InvalidateAsync(id);

        return await LoadDetailsAsync(id, cancellationToken);
    }

    public async Task DeleteAsync(Guid id, uint expectedVersion, CancellationToken cancellationToken)
    {
        var product = await dbContext.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        dbContext.EnsureVersion(product, product.Version, expectedVersion);
        product.Delete(timeProvider.GetUtcNow());

        await dbContext.SaveChangesAsync(cancellationToken);
        await cacheInvalidator.InvalidateAsync(id);
    }

    public static string NormalizeSku(string sku)
    {
        return sku.Trim().ToUpperInvariant();
    }

    private async Task<PagedResult<ProductListItemResponse>> QueryListAsync(ProductListQuery query, CancellationToken cancellationToken)
    {
        var products = dbContext.Products.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            products = queryFilters.WhereNameOrSkuMatches(products, query.Search);
        }

        if (query.CategoryId is { } categoryId)
        {
            var categoryIds = await categoryService.GetSelfAndDescendantIdsAsync(categoryId, cancellationToken);
            products = products.Where(p => categoryIds.Contains(p.CategoryId));
        }

        if (query.BrandId is { } brandId)
        {
            products = products.Where(p => p.BrandId == brandId);
        }

        if (query.Status is { } status)
        {
            products = products.Where(p => p.Status == status);
        }

        if (query.MinPrice is { } minPrice)
        {
            products = products.Where(p => p.BasePrice >= minPrice);
        }

        if (query.MaxPrice is { } maxPrice)
        {
            products = products.Where(p => p.BasePrice <= maxPrice);
        }

        if (query.Attributes is { Count: > 0 })
        {
            products = await ApplyAttributeFiltersAsync(products, query.Attributes, cancellationToken);
        }

        var totalCount = await products.CountAsync(cancellationToken);

        var rows = await ApplySort(products, query.Sort ?? ProductRules.DefaultSort)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(p => new
            {
                p.Id,
                p.Name,
                p.Slug,
                p.CategoryId,
                CategoryName = p.Category.Name,
                p.BrandId,
                BrandName = p.Brand != null ? p.Brand.Name : null,
                p.Status,
                p.BasePrice,
                p.Currency,
                MinPrice = p.Variants.Min(v => (decimal?)v.Price),
                MaxPrice = p.Variants.Max(v => (decimal?)v.Price),
                TotalStock = p.Variants.Sum(v => v.StockQuantity),
                VariantCount = p.Variants.Count,
                PrimaryImageKey = p.Images.OrderBy(i => i.SortOrder).Select(i => i.ObjectKey).FirstOrDefault(),
                p.CreatedAt,
                p.UpdatedAt
            })
            .ToListAsync(cancellationToken);

        return new PagedResult<ProductListItemResponse>
        {
            Items = rows.Select(r => new ProductListItemResponse
            {
                Id = r.Id,
                Name = r.Name,
                Slug = r.Slug,
                CategoryId = r.CategoryId,
                CategoryName = r.CategoryName,
                BrandId = r.BrandId,
                BrandName = r.BrandName,
                Status = r.Status,
                BasePrice = r.BasePrice,
                Currency = r.Currency,
                MinPrice = r.MinPrice,
                MaxPrice = r.MaxPrice,
                TotalStock = r.TotalStock,
                VariantCount = r.VariantCount,
                PrimaryImageUrl = r.PrimaryImageKey is null ? null : fileStorage.GetPublicUrl(r.PrimaryImageKey),
                CreatedAt = r.CreatedAt,
                UpdatedAt = r.UpdatedAt
            }).ToList(),
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = totalCount
        };
    }

    private async Task<IQueryable<Product>> ApplyAttributeFiltersAsync(IQueryable<Product> products, Dictionary<string, string> filters, CancellationToken cancellationToken)
    {
        var definitions = (await attributeDefinitionService.ListAsync(cancellationToken))
            .ToDictionary(d => d.Code, StringComparer.Ordinal);

        var errors = new ValidationErrors();
        var conditions = new List<(bool IsVariantAxis, string Json)>();

        foreach (var (code, rawValue) in filters)
        {
            if (!definitions.TryGetValue(code, out var definition))
            {
                errors.Add($"attributes.{code}", $"'{code}' is not a known attribute.");
                continue;
            }

            if (AttributeSchemaValidator.ParseFilterValue(definition, rawValue) is not { } value)
            {
                errors.Add($"attributes.{code}", $"'{rawValue}' is not a valid value for '{definition.Name}'.");
                continue;
            }

            conditions.Add((definition.IsVariantAxis, new JsonObject { [definition.Code] = value }.ToJsonString()));
        }

        errors.ThrowIfAny();

        foreach (var (isVariantAxis, json) in conditions)
        {
            products = isVariantAxis
                ? queryFilters.WhereAnyVariantOptionsContain(products, json)
                : queryFilters.WhereAttributesContain(products, json);
        }

        return products;
    }

    private static IQueryable<Product> ApplySort(IQueryable<Product> products, string sort)
    {
        var ordered = sort switch
        {
            "name" => products.OrderBy(p => p.Name),
            "-name" => products.OrderByDescending(p => p.Name),
            "price" => products.OrderBy(p => p.BasePrice),
            "-price" => products.OrderByDescending(p => p.BasePrice),
            "createdAt" => products.OrderBy(p => p.CreatedAt),
            _ => products.OrderByDescending(p => p.CreatedAt)
        };

        return ordered.ThenBy(p => p.Id);
    }

    private async Task<ProductDetailsResponse> LoadDetailsAsync(Guid id, CancellationToken cancellationToken)
    {
        var product = await dbContext.Products
            .AsNoTracking()
            .AsSplitQuery()
            .Include(p => p.Category)
            .Include(p => p.Brand)
            .Include(p => p.Variants)
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        return product.ToDetailsResponse(fileStorage);
    }

    private async Task ValidateReferencesAsync(Guid categoryId, Guid? brandId, ValidationErrors errors, CancellationToken cancellationToken)
    {
        if (!await dbContext.Categories.AnyAsync(c => c.Id == categoryId, cancellationToken))
        {
            errors.Add("categoryId", "The category does not exist.");
        }

        if (brandId is { } id && !await dbContext.Brands.AnyAsync(b => b.Id == id, cancellationToken))
        {
            errors.Add("brandId", "The brand does not exist.");
        }
    }

    private static void EnsureVariantsMatchSchema(Product product, IReadOnlyCollection<CategoryAttributeResponse> schema)
    {
        var errors = new ValidationErrors();
        foreach (var variant in product.Variants.Where(v => !v.IsDeleted))
        {
            AttributeSchemaValidator.NormalizeOptions(schema, JsonCanonicalizer.ToDictionary(variant.Options), variant.Sku, errors);
        }

        if (errors.HasErrors)
        {
            throw new ConflictException("product.variants_incompatible", "The existing variants do not match the variant attributes of the new category.");
        }
    }

    private async Task<string> ResolveSlugAsync(string? requestedSlug, string name, CancellationToken cancellationToken)
    {
        if (requestedSlug is not null)
        {
            return requestedSlug;
        }

        var slug = SlugGenerator.Generate(name, ProductRules.SlugMaxLength - 7);
        if (slug.Length == 0)
        {
            throw new RequestValidationException("slug", "A slug could not be generated from the name. Provide one explicitly.");
        }

        if (await dbContext.Products.AnyAsync(p => p.Slug == slug, cancellationToken))
        {
            slug = $"{slug}-{Convert.ToHexString(RandomNumberGenerator.GetBytes(3)).ToLowerInvariant()}";
        }

        return slug;
    }

    private static string? NormalizeDescription(string? description)
    {
        return string.IsNullOrWhiteSpace(description) ? null : description.Trim();
    }

    private static string NormalizeCurrency(string? currency)
    {
        return string.IsNullOrWhiteSpace(currency) ? ProductRules.DefaultCurrency : currency.Trim().ToUpperInvariant();
    }

    private static string ComputeQueryHash(ProductListQuery query)
    {
        var normalized = new
        {
            query.Page,
            query.PageSize,
            Search = query.Search?.Trim().ToLowerInvariant(),
            query.CategoryId,
            query.BrandId,
            query.Status,
            query.MinPrice,
            query.MaxPrice,
            Sort = query.Sort ?? ProductRules.DefaultSort,
            Attributes = query.Attributes?
                .OrderBy(a => a.Key, StringComparer.Ordinal)
                .Select(a => $"{a.Key}={a.Value.Trim().ToLowerInvariant()}")
                .ToArray()
        };

        var json = JsonSerializer.Serialize(normalized, HashSerializerOptions);
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(json)))[..32];
    }
}
