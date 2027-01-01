using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Application.Features.AttributeDefinitions;

public sealed class AttributeDefinitionResponse
{
    public Guid Id { get; init; }

    public string Code { get; init; } = string.Empty;

    public string Name { get; init; } = string.Empty;

    public AttributeDataType DataType { get; init; }

    public IReadOnlyList<string> AllowedValues { get; init; } = [];

    public bool IsVariantAxis { get; init; }

    public uint Version { get; init; }
}
