using System.Net;
using System.Net.Http.Json;
using ProductCatalog.Application.Common;
using ProductCatalog.Application.Features.Products;
using ProductCatalog.IntegrationTests.Infrastructure;

namespace ProductCatalog.IntegrationTests.Products;

[Collection(ApiCollection.Name)]
public class IdempotencyTests(ApiFactory factory)
{
    private readonly CatalogApi _api = new(factory);

    [Fact]
    public async Task RepeatedCreateWithSameKey_ReplaysOriginalResponse()
    {
        var client = await _api.AdminAsync();
        var payload = await NewPayloadAsync(client);
        var key = Guid.NewGuid().ToString();

        var first = await PostWithKeyAsync(client, payload, key);
        var second = await PostWithKeyAsync(client, payload, key);

        first.StatusCode.Should().Be(HttpStatusCode.Created);
        second.StatusCode.Should().Be(HttpStatusCode.Created);
        second.Headers.GetValues("Idempotent-Replayed").Should().ContainSingle().Which.Should().Be("true");
        var original = await first.ReadAsAsync<ProductDetailsResponse>();
        var replayed = await second.ReadAsAsync<ProductDetailsResponse>();
        replayed.Id.Should().Be(original.Id);
    }

    [Fact]
    public async Task SameKeyWithDifferentPayload_Returns422()
    {
        var client = await _api.AdminAsync();
        var key = Guid.NewGuid().ToString();
        await PostWithKeyAsync(client, await NewPayloadAsync(client), key);

        var response = await PostWithKeyAsync(client, await NewPayloadAsync(client), key);

        response.StatusCode.Should().Be(HttpStatusCode.UnprocessableEntity);
        (await response.ReadProblemAsync()).Code.Should().Be("idempotency_key_reused");
    }

    [Fact]
    public async Task ParallelRequestsWithSameKey_CreateExactlyOneProduct()
    {
        var client = await _api.AdminAsync();
        var categoryId = await CatalogApi.GetCategoryIdAsync(client, CatalogApi.TShirtsSlug);
        var suffix = ProductPayloads.UniqueSuffix();
        var payload = ProductPayloads.TShirt(categoryId, suffix);
        var key = Guid.NewGuid().ToString();

        var responses = await Task.WhenAll(Enumerable.Range(0, 6).Select(_ => PostWithKeyAsync(client, payload, key)));

        responses.Should().OnlyContain(r => r.StatusCode == HttpStatusCode.Created);
        var ids = await Task.WhenAll(responses.Select(async r => (await r.ReadAsAsync<ProductDetailsResponse>()).Id));
        ids.Distinct().Should().ContainSingle();

        var page = await client.GetFromJsonAsync<PagedResult<ProductListItemResponse>>($"/api/v1/products?search={suffix}", ApiJson.Options);
        page!.TotalCount.Should().Be(1);
    }

    [Fact]
    public async Task RepeatedStockAdjustmentWithSameKey_AppliesOnce()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client, stockQuantity: 10);
        var variant = created.Product.Variants[0];
        var key = Guid.NewGuid().ToString();

        for (var attempt = 0; attempt < 3; attempt++)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, $"/api/v1/products/{created.Product.Id}/variants/{variant.Id}/stock-adjustments")
            {
                Content = JsonContent.Create(new { delta = -4 })
            };
            request.Headers.Add("Idempotency-Key", key);
            var response = await client.SendAsync(request);
            response.StatusCode.Should().Be(HttpStatusCode.OK);
            (await response.ReadAsAsync<ProductVariantResponse>()).StockQuantity.Should().Be(6);
        }

        var current = await CatalogApi.GetProductAsync(client, created.Product.Id);
        current.Product.Variants[0].StockQuantity.Should().Be(6);
    }

    private static async Task<object> NewPayloadAsync(HttpClient client)
    {
        var categoryId = await CatalogApi.GetCategoryIdAsync(client, CatalogApi.TShirtsSlug);
        return ProductPayloads.TShirt(categoryId, ProductPayloads.UniqueSuffix());
    }

    private static async Task<HttpResponseMessage> PostWithKeyAsync(HttpClient client, object payload, string key)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/products")
        {
            Content = JsonContent.Create(payload)
        };
        request.Headers.Add("Idempotency-Key", key);
        return await client.SendAsync(request);
    }
}
