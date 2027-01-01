using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Features.AttributeDefinitions;

public static class AttributeDefinitionMappings
{
    public static AttributeDefinitionResponse ToResponse(this AttributeDefinition definition)
    {
        return new AttributeDefinitionResponse
        {
            Id = definition.Id,
            Code = definition.Code,
            Name = definition.Name,
            DataType = definition.DataType,
            AllowedValues = definition.AllowedValues,
            IsVariantAxis = definition.IsVariantAxis,
            Version = definition.Version
        };
    }
}
