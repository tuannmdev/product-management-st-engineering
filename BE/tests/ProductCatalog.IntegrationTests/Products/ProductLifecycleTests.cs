using System.Net;
using System.Net.Http.Json;
using ProductCatalog.Application.Features.Products;
using ProductCatalog.Domain.Enums;
using ProductCatalog.IntegrationTests.Infrastructure;

namespace ProductCatalog.IntegrationTests.Products;

[Collection(ApiCollection.Name)]
public class ProductLifecycleTests(ApiFactory factory)
{
    private readonly CatalogApi _api = new(factory);

    [Fact]
    public async Task Create_ReturnsCreatedProductWithETagAndLocation()
    {
        var client = await _api.AdminAsync();
        var categoryId = await CatalogApi.GetCategoryIdAsync(client, CatalogApi.TShirtsSlug);
        var suffix = ProductPayloads.UniqueSuffix();

        var response = await client.PostAsJsonAsync("/api/v1/products", ProductPayloads.TShirt(categoryId, suffix, variantCount: 2));

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        response.Headers.ETag.Should().NotBeNull();
        var product = await response.ReadAsAsync<ProductDetailsResponse>();
        response.Headers.Location!.AbsolutePath.Should().EndWith($"/api/v1/products/{product.Id}");
        product.Status.Should().Be(ProductStatus.Draft);
        product.Slug.Should().Be($"integration-tee-{suffix}");
        product.Variants.Should().HaveCount(2);
        product.Variants.Select(v => v.Sku).Should().OnlyContain(sku => sku == sku.ToUpperInvariant());
        product.Attributes.GetProperty("material").GetString().Should().Be("Cotton");
    }

    [Fact]
    public async Task Update_WithoutIfMatch_Returns428()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);

        var response = await client.PutAsJsonAsync($"/api/v1/products/{created.Product.Id}", ProductPayloads.Details(created.Product.CategoryId, "Renamed"));

        response.StatusCode.Should().Be(HttpStatusCode.PreconditionRequired);
        (await response.ReadProblemAsync()).Code.Should().Be("precondition_required");
    }

    [Fact]
    public async Task Update_WithStaleETag_Returns412AndKeepsData()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);
        await SendUpdateAsync(client, created, "First rename");

        var stale = await SendUpdateAsync(client, created, "Second rename");

        stale.StatusCode.Should().Be(HttpStatusCode.PreconditionFailed);
        var current = await CatalogApi.GetProductAsync(client, created.Product.Id);
        current.Product.Name.Should().Be("First rename");
    }

    [Fact]
    public async Task Update_WithCurrentETag_ReturnsNewVersion()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);

        var response = await SendUpdateAsync(client, created, "Renamed Tee");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        response.EntityTag().Should().NotBe(created.ETag);
        var updated = await response.ReadAsAsync<ProductDetailsResponse>();
        updated.Name.Should().Be("Renamed Tee");
        updated.Slug.Should().Be(created.Product.Slug);
    }

    [Fact]
    public async Task Get_WithMatchingIfNoneMatch_Returns304()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);
        using var request = new HttpRequestMessage(HttpMethod.Get, $"/api/v1/products/{created.Product.Id}");
        request.Headers.TryAddWithoutValidation("If-None-Match", created.ETag);

        var response = await client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.NotModified);
    }

    [Fact]
    public async Task Activate_ThenArchive_ThenActivate_IsRejected()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);

        var activated = await SendStatusAsync(client, created.Product.Id, created.ETag, ProductStatus.Active);
        activated.StatusCode.Should().Be(HttpStatusCode.OK);
        var archived = await SendStatusAsync(client, created.Product.Id, activated.EntityTag(), ProductStatus.Archived);
        archived.StatusCode.Should().Be(HttpStatusCode.OK);

        var reactivated = await SendStatusAsync(client, created.Product.Id, archived.EntityTag(), ProductStatus.Active);

        reactivated.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await reactivated.ReadProblemAsync()).Code.Should().Be("product.invalid_status_transition");
    }

    [Fact]
    public async Task Delete_HidesProductAndReleasesSkuAndSlug()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);
        using var delete = new HttpRequestMessage(HttpMethod.Delete, $"/api/v1/products/{created.Product.Id}");
        delete.Headers.TryAddWithoutValidation("If-Match", created.ETag);

        var deleted = await client.SendAsync(delete);

        deleted.StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await client.GetAsync($"/api/v1/products/{created.Product.Id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        var recreated = await client.PostAsJsonAsync("/api/v1/products", new
        {
            name = created.Product.Name,
            slug = created.Product.Slug,
            categoryId = created.Product.CategoryId,
            basePrice = 199000m,
            attributes = new { material = "Cotton" },
            variants = new[] { new { sku = created.Product.Variants[0].Sku, price = 199000m, stockQuantity = 1, options = new { size = "M", color = "Black" } } }
        });
        recreated.StatusCode.Should().Be(HttpStatusCode.Created);
    }

    private static async Task<HttpResponseMessage> SendUpdateAsync(HttpClient client, CreatedProduct created, string name)
    {
        using var request = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/products/{created.Product.Id}")
        {
            Content = JsonContent.Create(ProductPayloads.Details(created.Product.CategoryId, name))
        };
        request.Headers.TryAddWithoutValidation("If-Match", created.ETag);
        return await client.SendAsync(request);
    }

    private static async Task<HttpResponseMessage> SendStatusAsync(HttpClient client, Guid id, string etag, ProductStatus status)
    {
        using var request = new HttpRequestMessage(HttpMethod.Patch, $"/api/v1/products/{id}/status")
        {
            Content = JsonContent.Create(new { status = status.ToString() })
        };
        request.Headers.TryAddWithoutValidation("If-Match", etag);
        return await client.SendAsync(request);
    }
}
