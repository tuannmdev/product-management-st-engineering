namespace ProductCatalog.Application.Features.Categories;

public sealed class CategoryResponse
{
    public Guid Id { get; init; }

    public string Name { get; init; } = string.Empty;

    public string Slug { get; init; } = string.Empty;

    public Guid? ParentId { get; init; }

    public uint Version { get; init; }

    public IReadOnlyList<CategoryAttributeResponse> Attributes { get; init; } = [];
}
