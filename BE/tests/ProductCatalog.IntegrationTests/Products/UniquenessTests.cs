using System.Net;
using System.Net.Http.Json;
using ProductCatalog.IntegrationTests.Infrastructure;

namespace ProductCatalog.IntegrationTests.Products;

[Collection(ApiCollection.Name)]
public class UniquenessTests(ApiFactory factory)
{
    private readonly CatalogApi _api = new(factory);

    [Fact]
    public async Task ParallelCreatesWithSameSku_OnlyOneSucceeds()
    {
        var client = await _api.AdminAsync();
        var categoryId = await CatalogApi.GetCategoryIdAsync(client, CatalogApi.TShirtsSlug);
        var sharedSku = $"RACE-{ProductPayloads.UniqueSuffix()}";

        var responses = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ =>
            client.PostAsJsonAsync("/api/v1/products", ProductPayloads.TShirt(categoryId, ProductPayloads.UniqueSuffix(), sku: sharedSku))));

        responses.Count(r => r.StatusCode == HttpStatusCode.Created).Should().Be(1);
        var conflicts = responses.Where(r => r.StatusCode != HttpStatusCode.Created).ToList();
        conflicts.Should().HaveCount(7).And.OnlyContain(r => r.StatusCode == HttpStatusCode.Conflict);
        var problem = await conflicts[0].ReadProblemAsync();
        problem.Code.Should().Be("unique_violation");
        problem.Errors.Should().ContainKey("sku");
    }

    [Fact]
    public async Task CreateWithExistingSlug_Returns409OnSlug()
    {
        var client = await _api.AdminAsync();
        var existing = await CatalogApi.CreateTShirtAsync(client);
        var suffix = ProductPayloads.UniqueSuffix();

        var response = await client.PostAsJsonAsync("/api/v1/products", new
        {
            name = "Another name",
            slug = existing.Product.Slug,
            categoryId = existing.Product.CategoryId,
            basePrice = 100000m,
            attributes = new { material = "Cotton" },
            variants = new[] { new { sku = $"SLUG-{suffix}", price = 100000m, stockQuantity = 1, options = new { size = "M", color = "Black" } } }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await response.ReadProblemAsync()).Errors.Should().ContainKey("slug");
    }

    [Fact]
    public async Task AddVariantWithExistingOptions_Returns409()
    {
        var client = await _api.AdminAsync();
        var created = await CatalogApi.CreateTShirtAsync(client);

        var response = await client.PostAsJsonAsync($"/api/v1/products/{created.Product.Id}/variants", new
        {
            sku = $"DUP-{ProductPayloads.UniqueSuffix()}",
            price = 199000m,
            stockQuantity = 3,
            options = new { color = "black", size = "s" }
        });

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await response.ReadProblemAsync()).Code.Should().Be("variant.duplicate_options");
    }

    [Fact]
    public async Task CreateWithDuplicateOptionsInRequest_Returns400()
    {
        var client = await _api.AdminAsync();
        var categoryId = await CatalogApi.GetCategoryIdAsync(client, CatalogApi.TShirtsSlug);
        var suffix = ProductPayloads.UniqueSuffix();

        var response = await client.PostAsJsonAsync("/api/v1/products", new
        {
            name = $"Duplicate options {suffix}",
            categoryId,
            basePrice = 100000m,
            attributes = new { material = "Cotton" },
            variants = new[]
            {
                new { sku = $"A-{suffix}", price = 100000m, stockQuantity = 1, options = new { size = "M", color = "Black" } },
                new { sku = $"B-{suffix}", price = 100000m, stockQuantity = 1, options = new { size = "M", color = "Black" } }
            }
        });

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.ReadProblemAsync()).Errors.Should().ContainKey("variants[1].options");
    }
}
