namespace ProductCatalog.Application.Features.AttributeDefinitions;

public sealed class UpdateAttributeDefinitionRequest
{
    public string Name { get; init; } = string.Empty;

    public List<string>? AllowedValues { get; init; }

    public bool IsVariantAxis { get; init; }
}
