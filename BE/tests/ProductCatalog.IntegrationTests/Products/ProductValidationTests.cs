using System.Net;
using System.Net.Http.Json;
using ProductCatalog.IntegrationTests.Infrastructure;

namespace ProductCatalog.IntegrationTests.Products;

[Collection(ApiCollection.Name)]
public class ProductValidationTests(ApiFactory factory)
{
    private readonly CatalogApi _api = new(factory);

    [Fact]
    public async Task MissingRequiredAttribute_Returns400OnAttributeField()
    {
        var client = await _api.AdminAsync();
        var categoryId = await CatalogApi.GetCategoryIdAsync(client, CatalogApi.TShirtsSlug);

        var response = await client.PostAsJsonAsync("/api/v1/products", new
        {
            name = $"No material {ProductPayloads.UniqueSuffix()}",
            categoryId,
            basePrice = 100000m,
            attributes = new { fit = "Slim" },
            variants = Array.Empty<object>()
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.ReadProblemAsync()).Errors.Should().ContainKey("attributes.material");
    }

    [Fact]
    public async Task VariantOptionOutsideAllowedValues_Returns400OnOptionField()
    {
        var client = await _api.AdminAsync();
        var categoryId = await CatalogApi.GetCategoryIdAsync(client, CatalogApi.TShirtsSlug);
        var suffix = ProductPayloads.UniqueSuffix();

        var response = await client.PostAsJsonAsync("/api/v1/products", new
        {
            name = $"Bad option {suffix}",
            categoryId,
            basePrice = 100000m,
            attributes = new { material = "Cotton" },
            variants = new[] { new { sku = $"BAD-{suffix}", price = 100000m, stockQuantity = 1, options = new { size = "XXXL", color = "Black" } } }
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.ReadProblemAsync()).Errors.Should().ContainKey("variants[0].options.size");
    }

    [Fact]
    public async Task UnknownCategory_Returns400()
    {
        var client = await _api.AdminAsync();

        var response = await client.PostAsJsonAsync("/api/v1/products", ProductPayloads.TShirt(Guid.NewGuid(), ProductPayloads.UniqueSuffix()));

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.ReadProblemAsync()).Errors.Should().ContainKey("categoryId");
    }

    [Fact]
    public async Task ActivateWithoutVariants_Returns409()
    {
        var client = await _api.AdminAsync();
        var categoryId = await CatalogApi.GetCategoryIdAsync(client, CatalogApi.TShirtsSlug);

        var response = await client.PostAsJsonAsync("/api/v1/products", new
        {
            name = $"Empty {ProductPayloads.UniqueSuffix()}",
            categoryId,
            basePrice = 100000m,
            status = "Active",
            attributes = new { material = "Cotton" },
            variants = Array.Empty<object>()
        });

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await response.ReadProblemAsync()).Code.Should().Be("product.no_variants");
    }

    [Fact]
    public async Task MalformedJsonValue_Returns400WithFieldKey()
    {
        var client = await _api.AdminAsync();
        using var content = new StringContent("""{"name":"X","basePrice":"cheap"}""", System.Text.Encoding.UTF8, "application/json");

        var response = await client.PostAsync("/api/v1/products", content);

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.ReadProblemAsync()).Errors.Should().ContainKey("basePrice");
    }

    [Fact]
    public async Task ListWithPageSizeAboveLimit_Returns400()
    {
        var client = await _api.AdminAsync();

        var response = await client.GetAsync("/api/v1/products?pageSize=101");

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.ReadProblemAsync()).Errors.Should().ContainKey("pageSize");
    }
}
