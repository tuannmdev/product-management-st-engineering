using ProductCatalog.Application.Abstractions;
using ProductCatalog.Application.Common.Caching;

namespace ProductCatalog.Application.Features.Products;

public class ProductCacheInvalidator(ICacheService cache)
{
    public async Task InvalidateAsync(Guid productId)
    {
        var catalogVersion = await cache.GetVersionAsync(CacheKeys.CatalogGroup, CancellationToken.None);
        await cache.RemoveAsync(CacheKeys.Product(catalogVersion, productId), CancellationToken.None);
        await cache.BumpVersionAsync(CacheKeys.ProductListGroup, CancellationToken.None);
    }
}
