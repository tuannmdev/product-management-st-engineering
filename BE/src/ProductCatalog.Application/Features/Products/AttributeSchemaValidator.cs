using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;
using ProductCatalog.Application.Common;
using ProductCatalog.Application.Features.AttributeDefinitions;
using ProductCatalog.Application.Features.Categories;
using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Application.Features.Products;

public static class AttributeSchemaValidator
{
    public static string NormalizeAttributes(IReadOnlyCollection<CategoryAttributeResponse> schema, IReadOnlyDictionary<string, JsonElement>? values, string fieldPrefix, ValidationErrors errors)
    {
        return Normalize(schema.Where(a => !a.IsVariantAxis), values, fieldPrefix, false, errors);
    }

    public static string NormalizeOptions(IReadOnlyCollection<CategoryAttributeResponse> schema, IReadOnlyDictionary<string, JsonElement>? values, string fieldPrefix, ValidationErrors errors)
    {
        return Normalize(schema.Where(a => a.IsVariantAxis), values, fieldPrefix, true, errors);
    }

    public static JsonNode? ParseFilterValue(AttributeDefinitionResponse definition, string rawValue)
    {
        var value = rawValue.Trim();

        return definition.DataType switch
        {
            AttributeDataType.Text => value.Length == 0 ? null : JsonValue.Create(value),
            AttributeDataType.Number => decimal.TryParse(value, NumberStyles.Number, CultureInfo.InvariantCulture, out var number) ? JsonValue.Create(number) : null,
            AttributeDataType.Boolean => bool.TryParse(value, out var flag) ? JsonValue.Create(flag) : null,
            AttributeDataType.Enum => MatchAllowedValue(definition.AllowedValues, value) is { } allowed ? JsonValue.Create(allowed) : null,
            _ => null
        };
    }

    private static string Normalize(IEnumerable<CategoryAttributeResponse> definitions, IReadOnlyDictionary<string, JsonElement>? values, string fieldPrefix, bool requireAll, ValidationErrors errors)
    {
        var lookup = definitions.ToDictionary(d => d.Code, StringComparer.Ordinal);
        var provided = values ?? new Dictionary<string, JsonElement>();
        var normalized = new SortedDictionary<string, JsonNode?>(StringComparer.Ordinal);

        foreach (var (code, value) in provided)
        {
            var field = $"{fieldPrefix}.{code}";
            if (!lookup.TryGetValue(code, out var definition))
            {
                errors.Add(field, $"'{code}' is not a valid attribute for this category.");
                continue;
            }

            if (value.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined)
            {
                continue;
            }

            if (NormalizeValue(definition, value) is { } node)
            {
                normalized[code] = node;
            }
            else
            {
                errors.Add(field, DescribeExpectedValue(definition));
            }
        }

        foreach (var definition in lookup.Values)
        {
            var isMissing = !provided.TryGetValue(definition.Code, out var value)
                || value.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined;

            if ((requireAll || definition.IsRequired) && isMissing)
            {
                errors.Add($"{fieldPrefix}.{definition.Code}", $"'{definition.Name}' is required.");
            }
        }

        return new JsonObject(normalized).ToJsonString();
    }

    private static JsonNode? NormalizeValue(CategoryAttributeResponse definition, JsonElement value)
    {
        switch (definition.DataType)
        {
            case AttributeDataType.Text when value.ValueKind == JsonValueKind.String:
                var text = value.GetString()!.Trim();
                return text.Length is > 0 and <= AttributeDefinitionRules.TextValueMaxLength ? JsonValue.Create(text) : null;

            case AttributeDataType.Number when value.ValueKind == JsonValueKind.Number && value.TryGetDecimal(out var number):
                return JsonValue.Create(number);

            case AttributeDataType.Boolean when value.ValueKind is JsonValueKind.True or JsonValueKind.False:
                return JsonValue.Create(value.GetBoolean());

            case AttributeDataType.Enum when value.ValueKind == JsonValueKind.String:
                return MatchAllowedValue(definition.AllowedValues, value.GetString()!.Trim()) is { } allowed ? JsonValue.Create(allowed) : null;

            default:
                return null;
        }
    }

    private static string? MatchAllowedValue(IReadOnlyList<string> allowedValues, string value)
    {
        return allowedValues.FirstOrDefault(v => string.Equals(v, value, StringComparison.OrdinalIgnoreCase));
    }

    private static string DescribeExpectedValue(CategoryAttributeResponse definition)
    {
        return definition.DataType switch
        {
            AttributeDataType.Text => $"'{definition.Name}' must be a non-empty text of at most {AttributeDefinitionRules.TextValueMaxLength} characters.",
            AttributeDataType.Number => $"'{definition.Name}' must be a number.",
            AttributeDataType.Boolean => $"'{definition.Name}' must be true or false.",
            AttributeDataType.Enum => $"'{definition.Name}' must be one of: {string.Join(", ", definition.AllowedValues)}.",
            _ => $"'{definition.Name}' has an invalid value."
        };
    }
}
