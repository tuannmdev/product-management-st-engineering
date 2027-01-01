using System.Text.Json;
using System.Text.Json.Serialization;

namespace ProductCatalog.IntegrationTests.Infrastructure;

public static class ApiJson
{
    public static JsonSerializerOptions Options { get; } = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };
}
