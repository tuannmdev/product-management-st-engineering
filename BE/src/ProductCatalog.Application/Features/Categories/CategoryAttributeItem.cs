namespace ProductCatalog.Application.Features.Categories;

public sealed class CategoryAttributeItem
{
    public Guid AttributeDefinitionId { get; init; }

    public bool IsRequired { get; init; }

    public int DisplayOrder { get; init; }
}
