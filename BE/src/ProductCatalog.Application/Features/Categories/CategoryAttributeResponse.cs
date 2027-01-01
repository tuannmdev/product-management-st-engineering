using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Application.Features.Categories;

public sealed class CategoryAttributeResponse
{
    public Guid AttributeDefinitionId { get; init; }

    public string Code { get; init; } = string.Empty;

    public string Name { get; init; } = string.Empty;

    public AttributeDataType DataType { get; init; }

    public IReadOnlyList<string> AllowedValues { get; init; } = [];

    public bool IsVariantAxis { get; init; }

    public bool IsRequired { get; init; }

    public int DisplayOrder { get; init; }
}
