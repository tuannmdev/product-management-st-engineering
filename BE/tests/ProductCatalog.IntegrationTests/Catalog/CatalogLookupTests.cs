using System.Net;
using System.Net.Http.Json;
using ProductCatalog.Application.Features.AttributeDefinitions;
using ProductCatalog.Application.Features.Brands;
using ProductCatalog.Application.Features.Categories;
using ProductCatalog.IntegrationTests.Infrastructure;

namespace ProductCatalog.IntegrationTests.Catalog;

[Collection(ApiCollection.Name)]
public class CatalogLookupTests(ApiFactory factory)
{
    private readonly CatalogApi _api = new(factory);

    [Fact]
    public async Task CategoryAttributes_DescribeDynamicSchema()
    {
        var client = await _api.ViewerAsync();
        var categoryId = await CatalogApi.GetCategoryIdAsync(client, CatalogApi.TShirtsSlug);

        var attributes = await client.GetFromJsonAsync<List<CategoryAttributeResponse>>($"/api/v1/categories/{categoryId}/attributes", ApiJson.Options)
            ?? [];

        attributes.Where(a => a.IsVariantAxis).Select(a => a.Code).Should().BeEquivalentTo("size", "color");
        attributes.Single(a => a.Code == "material").IsRequired.Should().BeTrue();
    }

    [Fact]
    public async Task DeleteCategoryWithProducts_Returns409()
    {
        var client = await _api.AdminAsync();
        var categoryId = await CatalogApi.GetCategoryIdAsync(client, CatalogApi.TShirtsSlug);
        var category = await client.GetAsync($"/api/v1/categories/{categoryId}");
        using var request = new HttpRequestMessage(HttpMethod.Delete, $"/api/v1/categories/{categoryId}");
        request.Headers.TryAddWithoutValidation("If-Match", category.EntityTag());

        var response = await client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task NewAttributeAssignedToCategory_IsValidatedOnProducts()
    {
        var client = await _api.AdminAsync();
        var suffix = ProductPayloads.UniqueSuffix();
        var definitionResponse = await client.PostAsJsonAsync("/api/v1/attribute-definitions", new
        {
            code = $"neckline_{suffix}",
            name = "Neckline",
            dataType = "Enum",
            allowedValues = new[] { "Crew", "V-Neck" },
            isVariantAxis = false
        });
        definitionResponse.StatusCode.Should().Be(HttpStatusCode.Created);
        var definition = await definitionResponse.ReadAsAsync<AttributeDefinitionResponse>();

        var categoryResponse = await client.PostAsJsonAsync("/api/v1/categories", new { name = $"Polo {suffix}", slug = $"polo-{suffix}" });
        categoryResponse.StatusCode.Should().Be(HttpStatusCode.Created);
        var category = await categoryResponse.ReadAsAsync<CategoryResponse>();
        var assign = await client.PutAsJsonAsync($"/api/v1/categories/{category.Id}/attributes", new
        {
            attributes = new[] { new { attributeDefinitionId = definition.Id, isRequired = true, displayOrder = 1 } }
        });
        assign.StatusCode.Should().Be(HttpStatusCode.OK);

        var invalid = await client.PostAsJsonAsync("/api/v1/products", new
        {
            name = $"Polo {suffix}",
            categoryId = category.Id,
            basePrice = 300000m,
            attributes = new Dictionary<string, string> { [definition.Code] = "Turtle" },
            variants = Array.Empty<object>()
        });
        var valid = await client.PostAsJsonAsync("/api/v1/products", new
        {
            name = $"Polo {suffix}",
            categoryId = category.Id,
            basePrice = 300000m,
            attributes = new Dictionary<string, string> { [definition.Code] = "v-neck" },
            variants = Array.Empty<object>()
        });

        invalid.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await invalid.ReadProblemAsync()).Errors.Should().ContainKey($"attributes.{definition.Code}");
        valid.StatusCode.Should().Be(HttpStatusCode.Created);
    }

    [Fact]
    public async Task BrandCrud_EnforcesETagAndUniqueSlug()
    {
        var client = await _api.AdminAsync();
        var name = $"Brand {ProductPayloads.UniqueSuffix()}";

        var created = await client.PostAsJsonAsync("/api/v1/brands", new { name });
        var duplicate = await client.PostAsJsonAsync("/api/v1/brands", new { name });
        var brand = await created.ReadAsAsync<BrandResponse>();
        using var update = new HttpRequestMessage(HttpMethod.Put, $"/api/v1/brands/{brand.Id}") { Content = JsonContent.Create(new { name = name + " Updated" }) };
        update.Headers.TryAddWithoutValidation("If-Match", created.EntityTag());
        var updated = await client.SendAsync(update);
        using var delete = new HttpRequestMessage(HttpMethod.Delete, $"/api/v1/brands/{brand.Id}");
        delete.Headers.TryAddWithoutValidation("If-Match", updated.EntityTag());
        var deleted = await client.SendAsync(delete);

        created.StatusCode.Should().Be(HttpStatusCode.Created);
        duplicate.StatusCode.Should().Be(HttpStatusCode.Conflict);
        updated.StatusCode.Should().Be(HttpStatusCode.OK);
        deleted.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }
}
