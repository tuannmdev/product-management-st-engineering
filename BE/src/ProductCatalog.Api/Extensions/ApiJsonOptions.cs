using System.Text.Json;
using System.Text.Json.Serialization;

namespace ProductCatalog.Api.Extensions;

public static class ApiJsonOptions
{
    public static void Configure(JsonSerializerOptions options)
    {
        options.NumberHandling = JsonNumberHandling.Strict;
        options.Converters.Add(new JsonStringEnumConverter());
    }
}
