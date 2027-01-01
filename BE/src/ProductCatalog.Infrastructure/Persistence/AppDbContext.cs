using Microsoft.EntityFrameworkCore;
using Npgsql;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Application.Common.Exceptions;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Infrastructure.Persistence;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options), IAppDbContext
{
    public DbSet<Product> Products => Set<Product>();

    public DbSet<ProductVariant> ProductVariants => Set<ProductVariant>();

    public DbSet<ProductImage> ProductImages => Set<ProductImage>();

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<CategoryAttribute> CategoryAttributes => Set<CategoryAttribute>();

    public DbSet<Brand> Brands => Set<Brand>();

    public DbSet<AttributeDefinition> AttributeDefinitions => Set<AttributeDefinition>();

    public DbSet<User> Users => Set<User>();

    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    public DbSet<IdempotencyRecord> IdempotencyRecords => Set<IdempotencyRecord>();

    public override async Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        try
        {
            return await base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            throw new ConflictException("concurrency_conflict", "The resource was modified by another request. Reload it and try again.", exception);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException postgres)
        {
            switch (postgres.SqlState)
            {
                case PostgresErrorCodes.UniqueViolation:
                    throw new UniqueConstraintViolationException(postgres.ConstraintName, exception);
                case PostgresErrorCodes.ForeignKeyViolation:
                    throw new ConflictException("reference_violation", "The change references a resource that no longer exists or is still in use.", exception);
                case PostgresErrorCodes.CheckViolation:
                    throw new ConflictException("constraint_violation", "The change violates a data constraint.", exception);
                default:
                    throw;
            }
        }
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasPostgresExtension("pg_trgm");
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}
