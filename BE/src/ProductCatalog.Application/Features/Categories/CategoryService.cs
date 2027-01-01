using Microsoft.EntityFrameworkCore;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Application.Common;
using ProductCatalog.Application.Common.Caching;
using ProductCatalog.Application.Common.Exceptions;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Features.Categories;

public class CategoryService(IAppDbContext dbContext, ICacheService cache, TimeProvider timeProvider)
{
    private const string Resource = "Category";

    public Task<IReadOnlyList<CategoryTreeNodeResponse>> GetTreeAsync(CancellationToken cancellationToken)
    {
        return cache.GetOrCreateAsync<IReadOnlyList<CategoryTreeNodeResponse>>(
            CacheKeys.CategoryTree,
            async token =>
            {
                var categories = await dbContext.Categories
                    .AsNoTracking()
                    .OrderBy(c => c.Name)
                    .Select(c => new CategoryTreeNodeResponse
                    {
                        Id = c.Id,
                        Name = c.Name,
                        Slug = c.Slug,
                        ParentId = c.ParentId,
                        Version = c.Version
                    })
                    .ToListAsync(token);

                var lookup = categories.ToDictionary(c => c.Id);
                var roots = new List<CategoryTreeNodeResponse>();
                foreach (var category in categories)
                {
                    if (category.ParentId is { } parentId && lookup.TryGetValue(parentId, out var parent))
                    {
                        parent.Children.Add(category);
                    }
                    else
                    {
                        roots.Add(category);
                    }
                }

                return roots;
            },
            CacheDurations.Lookup,
            cancellationToken);
    }

    public async Task<IReadOnlyCollection<Guid>> GetSelfAndDescendantIdsAsync(Guid categoryId, CancellationToken cancellationToken)
    {
        var tree = await GetTreeAsync(cancellationToken);
        var pending = new Stack<CategoryTreeNodeResponse>(tree);
        CategoryTreeNodeResponse? match = null;

        while (pending.Count > 0)
        {
            var node = pending.Pop();
            if (node.Id == categoryId)
            {
                match = node;
                break;
            }

            foreach (var child in node.Children)
            {
                pending.Push(child);
            }
        }

        if (match is null)
        {
            return [categoryId];
        }

        var result = new List<Guid>();
        var descendants = new Stack<CategoryTreeNodeResponse>();
        descendants.Push(match);
        while (descendants.Count > 0)
        {
            var node = descendants.Pop();
            result.Add(node.Id);
            foreach (var child in node.Children)
            {
                descendants.Push(child);
            }
        }

        return result;
    }

    public async Task<CategoryResponse> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var category = await dbContext.Categories
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        return new CategoryResponse
        {
            Id = category.Id,
            Name = category.Name,
            Slug = category.Slug,
            ParentId = category.ParentId,
            Version = category.Version,
            Attributes = await GetAttributesAsync(id, cancellationToken)
        };
    }

    public async Task<IReadOnlyList<CategoryAttributeResponse>> GetAttributesAsync(Guid categoryId, CancellationToken cancellationToken)
    {
        var version = await cache.GetVersionAsync(CacheKeys.CategoryAttributesGroup, cancellationToken);

        return await cache.GetOrCreateAsync<IReadOnlyList<CategoryAttributeResponse>>(
            CacheKeys.CategoryAttributes(version, categoryId),
            async token =>
            {
                if (!await dbContext.Categories.AnyAsync(c => c.Id == categoryId, token))
                {
                    throw new NotFoundException(Resource, categoryId);
                }

                return await dbContext.CategoryAttributes
                    .AsNoTracking()
                    .Where(a => a.CategoryId == categoryId)
                    .OrderBy(a => a.DisplayOrder)
                    .ThenBy(a => a.AttributeDefinition.Code)
                    .Select(a => new CategoryAttributeResponse
                    {
                        AttributeDefinitionId = a.AttributeDefinitionId,
                        Code = a.AttributeDefinition.Code,
                        Name = a.AttributeDefinition.Name,
                        DataType = a.AttributeDefinition.DataType,
                        AllowedValues = a.AttributeDefinition.AllowedValues,
                        IsVariantAxis = a.AttributeDefinition.IsVariantAxis,
                        IsRequired = a.IsRequired,
                        DisplayOrder = a.DisplayOrder
                    })
                    .ToListAsync(token);
            },
            CacheDurations.Lookup,
            cancellationToken);
    }

    public async Task<CategoryResponse> CreateAsync(SaveCategoryRequest request, CancellationToken cancellationToken)
    {
        if (request.ParentId is { } parentId)
        {
            await EnsureParentExistsAsync(parentId, cancellationToken);
        }

        var category = new Category(request.Name.Trim(), ResolveSlug(request), request.ParentId);

        dbContext.Categories.Add(category);
        await dbContext.SaveChangesAsync(cancellationToken);
        await cache.RemoveAsync(CacheKeys.CategoryTree, CancellationToken.None);

        return await GetAsync(category.Id, cancellationToken);
    }

    public async Task<CategoryResponse> UpdateAsync(Guid id, SaveCategoryRequest request, uint expectedVersion, CancellationToken cancellationToken)
    {
        var category = await dbContext.Categories.FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        dbContext.EnsureVersion(category, category.Version, expectedVersion);

        if (request.ParentId is { } parentId && parentId != category.ParentId)
        {
            await EnsureParentExistsAsync(parentId, cancellationToken);
            await EnsureNotDescendantAsync(id, parentId, cancellationToken);
        }

        category.Update(request.Name.Trim(), request.Slug ?? category.Slug, request.ParentId);

        await dbContext.SaveChangesAsync(cancellationToken);
        await InvalidateAsync();

        return await GetAsync(id, cancellationToken);
    }

    public async Task DeleteAsync(Guid id, uint expectedVersion, CancellationToken cancellationToken)
    {
        var category = await dbContext.Categories.FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        dbContext.EnsureVersion(category, category.Version, expectedVersion);

        if (await dbContext.Categories.AnyAsync(c => c.ParentId == id, cancellationToken))
        {
            throw new ConflictException("category.has_children", "The category has sub-categories and cannot be deleted.");
        }

        if (await dbContext.Products.AnyAsync(p => p.CategoryId == id, cancellationToken))
        {
            throw new ConflictException("category.in_use", "The category still has products and cannot be deleted.");
        }

        category.Delete(timeProvider.GetUtcNow());
        await dbContext.SaveChangesAsync(cancellationToken);
        await InvalidateAsync();
    }

    public async Task<IReadOnlyList<CategoryAttributeResponse>> SetAttributesAsync(Guid id, SetCategoryAttributesRequest request, CancellationToken cancellationToken)
    {
        var category = await dbContext.Categories
            .Include(c => c.Attributes)
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new NotFoundException(Resource, id);

        var requestedIds = request.Attributes.Select(a => a.AttributeDefinitionId).ToList();
        var existingIds = await dbContext.AttributeDefinitions
            .Where(a => requestedIds.Contains(a.Id))
            .Select(a => a.Id)
            .ToListAsync(cancellationToken);

        var errors = new ValidationErrors();
        for (var index = 0; index < request.Attributes.Count; index++)
        {
            if (!existingIds.Contains(request.Attributes[index].AttributeDefinitionId))
            {
                errors.Add($"attributes[{index}].attributeDefinitionId", "The attribute definition does not exist.");
            }
        }

        errors.ThrowIfAny();

        category.SetAttributes(request.Attributes
            .Select(a => new CategoryAttributeAssignment(a.AttributeDefinitionId, a.IsRequired, a.DisplayOrder))
            .ToList());

        await dbContext.SaveChangesAsync(cancellationToken);
        await cache.BumpVersionAsync(CacheKeys.CategoryAttributesGroup, CancellationToken.None);

        return await GetAttributesAsync(id, cancellationToken);
    }

    private static string ResolveSlug(SaveCategoryRequest request)
    {
        var slug = request.Slug ?? SlugGenerator.Generate(request.Name, SaveCategoryRequestValidator.SlugMaxLength);
        if (slug.Length == 0)
        {
            throw new RequestValidationException("slug", "A slug could not be generated from the name. Provide one explicitly.");
        }

        return slug;
    }

    private async Task EnsureParentExistsAsync(Guid parentId, CancellationToken cancellationToken)
    {
        if (!await dbContext.Categories.AnyAsync(c => c.Id == parentId, cancellationToken))
        {
            throw new RequestValidationException("parentId", "The parent category does not exist.");
        }
    }

    private async Task EnsureNotDescendantAsync(Guid categoryId, Guid newParentId, CancellationToken cancellationToken)
    {
        var parents = await dbContext.Categories
            .AsNoTracking()
            .Select(c => new { c.Id, c.ParentId })
            .ToDictionaryAsync(c => c.Id, c => c.ParentId, cancellationToken);

        Guid? current = newParentId;
        while (current is { } currentId)
        {
            if (currentId == categoryId)
            {
                throw new RequestValidationException("parentId", "A category cannot be moved under itself or one of its descendants.");
            }

            current = parents.GetValueOrDefault(currentId);
        }
    }

    private async Task InvalidateAsync()
    {
        await cache.RemoveAsync(CacheKeys.CategoryTree, CancellationToken.None);
        await cache.BumpVersionAsync(CacheKeys.CatalogGroup, CancellationToken.None);
    }
}
