using ProductCatalog.Domain.Common;
using ProductCatalog.Domain.Enums;
using ProductCatalog.Domain.Exceptions;

namespace ProductCatalog.Domain.Entities;

public class AttributeDefinition : AuditableEntity
{
    private AttributeDefinition()
    {
    }

    public AttributeDefinition(string code, string name, AttributeDataType dataType, IEnumerable<string>? allowedValues, bool isVariantAxis)
    {
        Code = code;
        DataType = dataType;
        Apply(name, allowedValues, isVariantAxis);
    }

    public string Code { get; private set; } = null!;

    public string Name { get; private set; } = null!;

    public AttributeDataType DataType { get; private set; }

    public List<string> AllowedValues { get; private set; } = [];

    public bool IsVariantAxis { get; private set; }

    public uint Version { get; private set; }

    public void Update(string name, IEnumerable<string>? allowedValues, bool isVariantAxis)
    {
        Apply(name, allowedValues, isVariantAxis);
    }

    private void Apply(string name, IEnumerable<string>? allowedValues, bool isVariantAxis)
    {
        var values = allowedValues?
            .Select(v => v.Trim())
            .Where(v => v.Length > 0)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList() ?? [];

        if (DataType == AttributeDataType.Enum && values.Count == 0)
        {
            throw new DomainException("attribute.allowed_values_required", "An enum attribute must define at least one allowed value.");
        }

        if (isVariantAxis && DataType != AttributeDataType.Enum)
        {
            throw new DomainException("attribute.variant_axis_requires_enum", "Only enum attributes can be used as a variant axis.");
        }

        Name = name;
        AllowedValues = DataType == AttributeDataType.Enum ? values : [];
        IsVariantAxis = isVariantAxis;
    }
}
