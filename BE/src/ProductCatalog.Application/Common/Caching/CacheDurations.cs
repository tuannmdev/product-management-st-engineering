namespace ProductCatalog.Application.Common.Caching;

public static class CacheDurations
{
    public static readonly TimeSpan ProductDetails = TimeSpan.FromMinutes(10);

    public static readonly TimeSpan ProductList = TimeSpan.FromSeconds(60);

    public static readonly TimeSpan Lookup = TimeSpan.FromHours(1);
}
