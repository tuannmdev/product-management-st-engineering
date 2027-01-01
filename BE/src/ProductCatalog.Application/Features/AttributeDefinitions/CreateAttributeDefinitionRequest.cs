using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Application.Features.AttributeDefinitions;

public sealed class CreateAttributeDefinitionRequest
{
    public string Code { get; init; } = string.Empty;

    public string Name { get; init; } = string.Empty;

    public AttributeDataType? DataType { get; init; }

    public List<string>? AllowedValues { get; init; }

    public bool IsVariantAxis { get; init; }
}
