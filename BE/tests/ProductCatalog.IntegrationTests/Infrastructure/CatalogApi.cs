using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using ProductCatalog.Application.Features.Auth;
using ProductCatalog.Application.Features.Brands;
using ProductCatalog.Application.Features.Categories;
using ProductCatalog.Application.Features.Products;

namespace ProductCatalog.IntegrationTests.Infrastructure;

public sealed class CatalogApi(ApiFactory factory)
{
    public const string TShirtsSlug = "men-t-shirts";

    public HttpClient Anonymous()
    {
        return factory.CreateClient();
    }

    public HttpClient WithoutCookies()
    {
        return factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });
    }

    public Task<HttpClient> AdminAsync()
    {
        return SignInAsync(TestUsers.AdminEmail, TestUsers.AdminPassword);
    }

    public Task<HttpClient> ViewerAsync()
    {
        return SignInAsync(TestUsers.ViewerEmail, TestUsers.ViewerPassword);
    }

    public async Task<HttpClient> SignInAsync(string email, string password)
    {
        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/v1/auth/login", new { email, password });
        response.EnsureSuccessStatusCode();
        var token = await response.ReadAsAsync<AuthTokenResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token.AccessToken);
        return client;
    }

    public static async Task<Guid> GetCategoryIdAsync(HttpClient client, string slug)
    {
        var tree = await client.GetFromJsonAsync<List<CategoryTreeNodeResponse>>("/api/v1/categories", ApiJson.Options)
            ?? throw new InvalidOperationException("The category tree is empty.");
        return Flatten(tree).First(c => c.Slug == slug).Id;
    }

    public static async Task<Guid> GetBrandIdAsync(HttpClient client)
    {
        var brands = await client.GetFromJsonAsync<List<BrandResponse>>("/api/v1/brands", ApiJson.Options)
            ?? throw new InvalidOperationException("No brands were found.");
        return brands[0].Id;
    }

    public static async Task<CreatedProduct> CreateTShirtAsync(HttpClient client, int variantCount = 1, int stockQuantity = 10)
    {
        var categoryId = await GetCategoryIdAsync(client, TShirtsSlug);
        var response = await client.PostAsJsonAsync("/api/v1/products", ProductPayloads.TShirt(categoryId, ProductPayloads.UniqueSuffix(), variantCount, stockQuantity));
        response.EnsureSuccessStatusCode();
        return new CreatedProduct(await response.ReadAsAsync<ProductDetailsResponse>(), response.EntityTag());
    }

    public static async Task<CreatedProduct> GetProductAsync(HttpClient client, Guid id)
    {
        var response = await client.GetAsync($"/api/v1/products/{id}");
        response.EnsureSuccessStatusCode();
        return new CreatedProduct(await response.ReadAsAsync<ProductDetailsResponse>(), response.EntityTag());
    }

    private static IEnumerable<CategoryTreeNodeResponse> Flatten(IEnumerable<CategoryTreeNodeResponse> nodes)
    {
        return nodes.SelectMany(n => Flatten(n.Children).Prepend(n));
    }
}
