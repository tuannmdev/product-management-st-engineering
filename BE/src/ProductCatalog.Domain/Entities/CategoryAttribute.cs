namespace ProductCatalog.Domain.Entities;

public class CategoryAttribute
{
    private CategoryAttribute()
    {
    }

    internal CategoryAttribute(Guid categoryId, Guid attributeDefinitionId, bool isRequired, int displayOrder)
    {
        CategoryId = categoryId;
        AttributeDefinitionId = attributeDefinitionId;
        IsRequired = isRequired;
        DisplayOrder = displayOrder;
    }

    public Guid CategoryId { get; private set; }

    public Guid AttributeDefinitionId { get; private set; }

    public AttributeDefinition AttributeDefinition { get; private set; } = null!;

    public bool IsRequired { get; private set; }

    public int DisplayOrder { get; private set; }

    internal void Update(bool isRequired, int displayOrder)
    {
        IsRequired = isRequired;
        DisplayOrder = displayOrder;
    }
}
