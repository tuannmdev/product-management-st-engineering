using System.Net.Http.Json;

namespace ProductCatalog.IntegrationTests.Infrastructure;

public static class HttpResponseExtensions
{
    public static async Task<T> ReadAsAsync<T>(this HttpResponseMessage response)
    {
        var value = await response.Content.ReadFromJsonAsync<T>(ApiJson.Options);
        return value ?? throw new InvalidOperationException($"Response body of {(int)response.StatusCode} could not be read as {typeof(T).Name}.");
    }

    public static Task<Problem> ReadProblemAsync(this HttpResponseMessage response)
    {
        return response.ReadAsAsync<Problem>();
    }

    public static string EntityTag(this HttpResponseMessage response)
    {
        return response.Headers.ETag?.Tag ?? throw new InvalidOperationException("The response has no ETag header.");
    }
}
