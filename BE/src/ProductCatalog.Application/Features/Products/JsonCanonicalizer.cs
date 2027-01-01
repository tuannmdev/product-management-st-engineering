using System.Text.Json;
using System.Text.Json.Nodes;

namespace ProductCatalog.Application.Features.Products;

public static class JsonCanonicalizer
{
    public static string Canonicalize(JsonDocument document)
    {
        var root = document.RootElement;
        if (root.ValueKind != JsonValueKind.Object)
        {
            return root.GetRawText();
        }

        var properties = root.EnumerateObject()
            .OrderBy(p => p.Name, StringComparer.Ordinal)
            .Select(p => KeyValuePair.Create(p.Name, JsonNode.Parse(p.Value.GetRawText())));

        return new JsonObject(properties).ToJsonString();
    }

    public static Dictionary<string, JsonElement> ToDictionary(JsonDocument document)
    {
        return document.RootElement.ValueKind == JsonValueKind.Object
            ? document.RootElement.EnumerateObject().ToDictionary(p => p.Name, p => p.Value.Clone())
            : [];
    }
}
