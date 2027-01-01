using System.Net;
using System.Net.Http.Json;
using ProductCatalog.IntegrationTests.Infrastructure;

namespace ProductCatalog.IntegrationTests.Products;

[Collection(ApiCollection.Name)]
public class ConcurrencyTests(ApiFactory factory)
{
    private readonly CatalogApi _api = new(factory);

    [Fact]
    public async Task ParallelUpdatesWithSameVersion_OnlyOneWins()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);

        var responses = await Task.WhenAll(Enumerable.Range(0, 6).Select(async index =>
        {
            using var request = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/products/{created.Product.Id}")
            {
                Content = JsonContent.Create(ProductPayloads.Details(created.Product.CategoryId, $"Writer {index}"))
            };
            request.Headers.TryAddWithoutValidation("If-Match", created.ETag);
            return await client.SendAsync(request);
        }));

        responses.Count(r => r.StatusCode == HttpStatusCode.OK).Should().Be(1);
        responses.Where(r => r.StatusCode != HttpStatusCode.OK)
            .Select(r => r.StatusCode)
            .Should().OnlyContain(status => status == HttpStatusCode.PreconditionFailed || status == HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task ParallelStockDecrements_NeverOversell()
    {
        const int initialStock = 10;
        const int attempts = 25;
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client, stockQuantity: initialStock);
        var variant = created.Product.Variants[0];

        var responses = await Task.WhenAll(Enumerable.Range(0, attempts).Select(_ =>
            client.PostAsJsonAsync($"/api/v1/products/{created.Product.Id}/variants/{variant.Id}/stock-adjustments", new { delta = -1 })));

        responses.Count(r => r.StatusCode == HttpStatusCode.OK).Should().Be(initialStock);
        var rejected = responses.Where(r => r.StatusCode != HttpStatusCode.OK).ToList();
        rejected.Should().HaveCount(attempts - initialStock).And.OnlyContain(r => r.StatusCode == HttpStatusCode.Conflict);
        (await rejected[0].ReadProblemAsync()).Code.Should().Be("variant.insufficient_stock");

        var current = await CatalogApi.GetProductAsync(client, created.Product.Id);
        current.Product.Variants[0].StockQuantity.Should().Be(0);
    }
}
