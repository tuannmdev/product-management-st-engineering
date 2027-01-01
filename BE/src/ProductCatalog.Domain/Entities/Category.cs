using ProductCatalog.Domain.Common;
using ProductCatalog.Domain.Exceptions;

namespace ProductCatalog.Domain.Entities;

public class Category : AuditableEntity, ISoftDeletable
{
    private readonly List<Category> _children = [];
    private readonly List<CategoryAttribute> _attributes = [];

    private Category()
    {
    }

    public Category(string name, string slug, Guid? parentId)
    {
        Name = name;
        Slug = slug;
        ParentId = parentId;
    }

    public string Name { get; private set; } = null!;

    public string Slug { get; private set; } = null!;

    public Guid? ParentId { get; private set; }

    public Category? Parent { get; private set; }

    public IReadOnlyCollection<Category> Children => _children.AsReadOnly();

    public IReadOnlyCollection<CategoryAttribute> Attributes => _attributes.AsReadOnly();

    public bool IsDeleted { get; private set; }

    public DateTimeOffset? DeletedAt { get; private set; }

    public uint Version { get; private set; }

    public void Update(string name, string slug, Guid? parentId)
    {
        if (parentId == Id)
        {
            throw new DomainException("category.invalid_parent", "A category cannot be its own parent.");
        }

        Name = name;
        Slug = slug;
        ParentId = parentId;
    }

    public void SetAttributes(IReadOnlyCollection<CategoryAttributeAssignment> assignments)
    {
        var duplicated = assignments
            .GroupBy(a => a.AttributeDefinitionId)
            .Any(g => g.Count() > 1);

        if (duplicated)
        {
            throw new DomainException("category.duplicate_attribute", "An attribute can only be assigned to a category once.");
        }

        var requestedIds = assignments.Select(a => a.AttributeDefinitionId).ToHashSet();
        _attributes.RemoveAll(a => !requestedIds.Contains(a.AttributeDefinitionId));

        foreach (var assignment in assignments)
        {
            var existing = _attributes.Find(a => a.AttributeDefinitionId == assignment.AttributeDefinitionId);
            if (existing is null)
            {
                _attributes.Add(new CategoryAttribute(Id, assignment.AttributeDefinitionId, assignment.IsRequired, assignment.DisplayOrder));
            }
            else
            {
                existing.Update(assignment.IsRequired, assignment.DisplayOrder);
            }
        }
    }

    public void Delete(DateTimeOffset timestamp)
    {
        IsDeleted = true;
        DeletedAt = timestamp;
    }
}
