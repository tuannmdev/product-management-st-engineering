using Microsoft.EntityFrameworkCore;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Application.Common;
using ProductCatalog.Application.Common.Caching;
using ProductCatalog.Application.Common.Exceptions;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Features.AttributeDefinitions;

public class AttributeDefinitionService(IAppDbContext dbContext, ICacheService cache)
{
    private const string Resource = "Attribute definition";

    public Task<IReadOnlyList<AttributeDefinitionResponse>> ListAsync(CancellationToken cancellationToken)
    {
        return cache.GetOrCreateAsync<IReadOnlyList<AttributeDefinitionResponse>>(
            CacheKeys.AttributeDefinitions,
            async token =>
            {
                var definitions = await dbContext.AttributeDefinitions
                    .AsNoTracking()
                    .OrderBy(a => a.Code)
                    .ToListAsync(token);

                return definitions.Select(a => a.ToResponse()).ToList();
            },
            CacheDurations.Lookup,
            cancellationToken);
    }

    public async Task<AttributeDefinitionResponse> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var definition = await dbContext.AttributeDefinitions
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        return definition.ToResponse();
    }

    public async Task<AttributeDefinitionResponse> CreateAsync(CreateAttributeDefinitionRequest request, CancellationToken cancellationToken)
    {
        var definition = new AttributeDefinition(
            request.Code.Trim(),
            request.Name.Trim(),
            request.DataType!.Value,
            request.AllowedValues,
            request.IsVariantAxis);

        dbContext.AttributeDefinitions.Add(definition);
        await dbContext.SaveChangesAsync(cancellationToken);
        await InvalidateAsync();

        return await GetAsync(definition.Id, cancellationToken);
    }

    public async Task<AttributeDefinitionResponse> UpdateAsync(Guid id, UpdateAttributeDefinitionRequest request, uint expectedVersion, CancellationToken cancellationToken)
    {
        var definition = await dbContext.AttributeDefinitions.FirstOrDefaultAsync(a => a.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        dbContext.EnsureVersion(definition, definition.Version, expectedVersion);

        if (request.IsVariantAxis != definition.IsVariantAxis && await IsAssignedAsync(id, cancellationToken))
        {
            throw new ConflictException("attribute.in_use", "The variant axis flag cannot be changed while the attribute is assigned to a category.");
        }

        definition.Update(request.Name.Trim(), request.AllowedValues, request.IsVariantAxis);

        await dbContext.SaveChangesAsync(cancellationToken);
        await InvalidateAsync();

        return await GetAsync(id, cancellationToken);
    }

    public async Task DeleteAsync(Guid id, uint expectedVersion, CancellationToken cancellationToken)
    {
        var definition = await dbContext.AttributeDefinitions.FirstOrDefaultAsync(a => a.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        dbContext.EnsureVersion(definition, definition.Version, expectedVersion);

        if (await IsAssignedAsync(id, cancellationToken))
        {
            throw new ConflictException("attribute.in_use", "The attribute is assigned to one or more categories and cannot be deleted.");
        }

        dbContext.AttributeDefinitions.Remove(definition);
        await dbContext.SaveChangesAsync(cancellationToken);
        await InvalidateAsync();
    }

    private Task<bool> IsAssignedAsync(Guid id, CancellationToken cancellationToken)
    {
        return dbContext.CategoryAttributes.AnyAsync(a => a.AttributeDefinitionId == id, cancellationToken);
    }

    private async Task InvalidateAsync()
    {
        await cache.RemoveAsync(CacheKeys.AttributeDefinitions, CancellationToken.None);
        await cache.BumpVersionAsync(CacheKeys.CategoryAttributesGroup, CancellationToken.None);
    }
}
