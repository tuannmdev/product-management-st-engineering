namespace ProductCatalog.Domain.Entities;

public sealed class CategoryAttributeAssignment
{
    public CategoryAttributeAssignment(Guid attributeDefinitionId, bool isRequired, int displayOrder)
    {
        AttributeDefinitionId = attributeDefinitionId;
        IsRequired = isRequired;
        DisplayOrder = displayOrder;
    }

    public Guid AttributeDefinitionId { get; }

    public bool IsRequired { get; }

    public int DisplayOrder { get; }
}
