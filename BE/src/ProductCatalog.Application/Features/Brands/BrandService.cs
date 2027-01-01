using Microsoft.EntityFrameworkCore;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Application.Common;
using ProductCatalog.Application.Common.Caching;
using ProductCatalog.Application.Common.Exceptions;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Features.Brands;

public class BrandService(IAppDbContext dbContext, ICacheService cache, TimeProvider timeProvider)
{
    private const string Resource = "Brand";

    public Task<IReadOnlyList<BrandResponse>> ListAsync(CancellationToken cancellationToken)
    {
        return cache.GetOrCreateAsync<IReadOnlyList<BrandResponse>>(
            CacheKeys.Brands,
            async token =>
            {
                var brands = await dbContext.Brands
                    .AsNoTracking()
                    .OrderBy(b => b.Name)
                    .ToListAsync(token);

                return brands.Select(b => b.ToResponse()).ToList();
            },
            CacheDurations.Lookup,
            cancellationToken);
    }

    public async Task<BrandResponse> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var brand = await dbContext.Brands
            .AsNoTracking()
            .FirstOrDefaultAsync(b => b.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        return brand.ToResponse();
    }

    public async Task<BrandResponse> CreateAsync(SaveBrandRequest request, CancellationToken cancellationToken)
    {
        var brand = new Brand(request.Name.Trim(), ResolveSlug(request));

        dbContext.Brands.Add(brand);
        await dbContext.SaveChangesAsync(cancellationToken);
        await cache.RemoveAsync(CacheKeys.Brands, CancellationToken.None);

        return await GetAsync(brand.Id, cancellationToken);
    }

    public async Task<BrandResponse> UpdateAsync(Guid id, SaveBrandRequest request, uint expectedVersion, CancellationToken cancellationToken)
    {
        var brand = await dbContext.Brands.FirstOrDefaultAsync(b => b.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        dbContext.EnsureVersion(brand, brand.Version, expectedVersion);
        brand.Update(request.Name.Trim(), request.Slug ?? brand.Slug);

        await dbContext.SaveChangesAsync(cancellationToken);
        await InvalidateAsync();

        return await GetAsync(id, cancellationToken);
    }

    public async Task DeleteAsync(Guid id, uint expectedVersion, CancellationToken cancellationToken)
    {
        var brand = await dbContext.Brands.FirstOrDefaultAsync(b => b.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        dbContext.EnsureVersion(brand, brand.Version, expectedVersion);

        if (await dbContext.Products.AnyAsync(p => p.BrandId == id, cancellationToken))
        {
            throw new ConflictException("brand.in_use", "The brand still has products and cannot be deleted.");
        }

        brand.Delete(timeProvider.GetUtcNow());
        await dbContext.SaveChangesAsync(cancellationToken);
        await InvalidateAsync();
    }

    private static string ResolveSlug(SaveBrandRequest request)
    {
        var slug = request.Slug ?? SlugGenerator.Generate(request.Name, SaveBrandRequestValidator.SlugMaxLength);
        if (slug.Length == 0)
        {
            throw new RequestValidationException("slug", "A slug could not be generated from the name. Provide one explicitly.");
        }

        return slug;
    }

    private async Task InvalidateAsync()
    {
        await cache.RemoveAsync(CacheKeys.Brands, CancellationToken.None);
        await cache.BumpVersionAsync(CacheKeys.CatalogGroup, CancellationToken.None);
    }
}
