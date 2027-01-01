using ProductCatalog.Application.Abstractions;
using ProductCatalog.Application.Common.Exceptions;

namespace ProductCatalog.Application.Common;

public static class ConcurrencyGuard
{
    private const string VersionProperty = "Version";

    public static void EnsureVersion<TEntity>(this IAppDbContext dbContext, TEntity entity, uint currentVersion, uint expectedVersion)
        where TEntity : class
    {
        if (currentVersion != expectedVersion)
        {
            throw new PreconditionFailedException("The resource has been modified since it was retrieved. Reload it and try again.");
        }

        dbContext.Entry(entity).Property(VersionProperty).OriginalValue = expectedVersion;
    }
}
