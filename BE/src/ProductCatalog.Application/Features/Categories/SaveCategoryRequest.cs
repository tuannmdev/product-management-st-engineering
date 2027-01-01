namespace ProductCatalog.Application.Features.Categories;

public sealed class SaveCategoryRequest
{
    public string Name { get; init; } = string.Empty;

    public string? Slug { get; init; }

    public Guid? ParentId { get; init; }
}
