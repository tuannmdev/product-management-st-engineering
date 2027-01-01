namespace ProductCatalog.Application.Features.Categories;

public sealed class SetCategoryAttributesRequest
{
    public List<CategoryAttributeItem> Attributes { get; init; } = [];
}
