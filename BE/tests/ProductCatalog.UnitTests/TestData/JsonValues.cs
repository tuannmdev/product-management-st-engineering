using System.Text.Json;

namespace ProductCatalog.UnitTests.TestData;

public static class JsonValues
{
    public static Dictionary<string, JsonElement> Parse(string json)
    {
        using var document = JsonDocument.Parse(json);
        return document.RootElement.EnumerateObject().ToDictionary(p => p.Name, p => p.Value.Clone());
    }
}
