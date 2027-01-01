using System.Net.Http.Json;
using ProductCatalog.Application.Common;
using ProductCatalog.Application.Features.Products;
using ProductCatalog.IntegrationTests.Infrastructure;

namespace ProductCatalog.IntegrationTests.Products;

[Collection(ApiCollection.Name)]
public class ProductQueryTests(ApiFactory factory)
{
    private readonly CatalogApi _api = new(factory);

    [Fact]
    public async Task FilterByAttribute_ReturnsOnlyMatchingProducts()
    {
        var client = await _api.ViewerAsync();

        var page = await client.GetFromJsonAsync<PagedResult<ProductListItemResponse>>("/api/v1/products?attributes[material]=linen&pageSize=100", ApiJson.Options);

        page!.Items.Should().NotBeEmpty();
        page.Items.Should().Contain(p => p.Slug == "linen-midi-dress");
        page.Items.Should().NotContain(p => p.Slug == "essential-crew-neck-tee");
    }

    [Fact]
    public async Task SearchBySku_FindsProduct()
    {
        var client = await _api.ViewerAsync();

        var page = await client.GetFromJsonAsync<PagedResult<ProductListItemResponse>>("/api/v1/products?search=snkr-cnv-39-white", ApiJson.Options);

        page!.Items.Should().ContainSingle(p => p.Slug == "canvas-low-top-sneakers");
    }

    [Fact]
    public async Task SortByPriceDescending_IsOrdered()
    {
        var client = await _api.ViewerAsync();

        var page = await client.GetFromJsonAsync<PagedResult<ProductListItemResponse>>("/api/v1/products?sort=-price&pageSize=100", ApiJson.Options);

        page!.Items.Select(p => p.BasePrice).Should().BeInDescendingOrder();
    }

    [Fact]
    public async Task ReadAfterWrite_ReturnsFreshDataDespiteCache()
    {
        var admin = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(admin);
        await CatalogApi.GetProductAsync(admin, created.Product.Id);
        var newName = $"Cached rename {ProductPayloads.UniqueSuffix()}";

        using var update = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/products/{created.Product.Id}")
        {
            Content = JsonContent.Create(ProductPayloads.Details(created.Product.CategoryId, newName))
        };
        update.Headers.TryAddWithoutValidation("If-Match", created.ETag);
        (await admin.SendAsync(update)).EnsureSuccessStatusCode();

        var detail = await CatalogApi.GetProductAsync(admin, created.Product.Id);
        detail.Product.Name.Should().Be(newName);
        var page = await admin.GetFromJsonAsync<PagedResult<ProductListItemResponse>>($"/api/v1/products?search={Uri.EscapeDataString(newName)}", ApiJson.Options);
        page!.Items.Should().ContainSingle(p => p.Id == created.Product.Id);
    }
}
