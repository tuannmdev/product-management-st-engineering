using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using ProductCatalog.Application.Features.Products;
using ProductCatalog.IntegrationTests.Infrastructure;

namespace ProductCatalog.IntegrationTests.Products;

[Collection(ApiCollection.Name)]
public class ProductImageTests(ApiFactory factory)
{
    private static readonly byte[] PngBytes = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D];

    private readonly CatalogApi _api = new(factory);

    [Fact]
    public async Task Upload_StoresFileAndBecomesPrimaryImage()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);

        var response = await UploadAsync(client, created.Product.Id, PngBytes, "image/png");

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var image = await response.ReadAsAsync<ProductImageResponse>();
        image.IsPrimary.Should().BeTrue();
        image.ContentType.Should().Be("image/png");
        image.Url.Should().StartWith(InMemoryFileStorage.PublicBaseUrl);
        factory.FileStorage.Objects.Keys.Should().Contain(key => image.Url.EndsWith(key, StringComparison.Ordinal));

        var product = await CatalogApi.GetProductAsync(client, created.Product.Id);
        product.Product.Images.Should().ContainSingle(i => i.Id == image.Id);
    }

    [Fact]
    public async Task Upload_NonImageContent_Returns400()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);

        var response = await UploadAsync(client, created.Product.Id, "definitely not an image"u8.ToArray(), "image/png");

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.ReadProblemAsync()).Errors.Should().ContainKey("file");
    }

    [Fact]
    public async Task Upload_ContentTypeMismatch_Returns400()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);

        var response = await UploadAsync(client, created.Product.Id, PngBytes, "image/jpeg");

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.ReadProblemAsync()).Errors.Should().ContainKey("file");
    }

    [Fact]
    public async Task Upload_BeyondImageLimit_Returns409()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);
        for (var index = 0; index < 10; index++)
        {
            (await UploadAsync(client, created.Product.Id, PngBytes, "image/png")).StatusCode.Should().Be(HttpStatusCode.Created);
        }

        var response = await UploadAsync(client, created.Product.Id, PngBytes, "image/png");

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await response.ReadProblemAsync()).Code.Should().Be("product.too_many_images");
    }

    [Fact]
    public async Task ReorderAndDelete_UpdatePrimaryImageAndStorage()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);
        var first = await (await UploadAsync(client, created.Product.Id, PngBytes, "image/png")).ReadAsAsync<ProductImageResponse>();
        var second = await (await UploadAsync(client, created.Product.Id, PngBytes, "image/png")).ReadAsAsync<ProductImageResponse>();

        var reorder = await client.PutAsJsonAsync($"/api/v1/products/{created.Product.Id}/images/order", new { imageIds = new[] { second.Id, first.Id } });
        var ordered = await reorder.ReadAsAsync<List<ProductImageResponse>>();
        var delete = await client.DeleteAsync($"/api/v1/products/{created.Product.Id}/images/{second.Id}");

        ordered.Select(i => i.Id).Should().Equal(second.Id, first.Id);
        ordered[0].IsPrimary.Should().BeTrue();
        delete.StatusCode.Should().Be(HttpStatusCode.NoContent);
        factory.FileStorage.Objects.Keys.Should().NotContain(key => second.Url.EndsWith(key, StringComparison.Ordinal));
        var product = await CatalogApi.GetProductAsync(client, created.Product.Id);
        product.Product.Images.Should().ContainSingle().Which.IsPrimary.Should().BeTrue();
    }

    [Fact]
    public async Task Reorder_WithIncompleteList_Returns400()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);
        var first = await (await UploadAsync(client, created.Product.Id, PngBytes, "image/png")).ReadAsAsync<ProductImageResponse>();
        await UploadAsync(client, created.Product.Id, PngBytes, "image/png");

        var response = await client.PutAsJsonAsync($"/api/v1/products/{created.Product.Id}/images/order", new { imageIds = new[] { first.Id } });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    private static async Task<HttpResponseMessage> UploadAsync(HttpClient client, Guid productId, byte[] content, string contentType)
    {
        using var form = new MultipartFormDataContent();
        var file = new ByteArrayContent(content);
        file.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        form.Add(file, "file", "image.bin");
        return await client.PostAsync($"/api/v1/products/{productId}/images", form);
    }
}
