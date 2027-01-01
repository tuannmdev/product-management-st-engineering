using System.Net;
using System.Net.Http.Json;
using ProductCatalog.Application.Features.Auth;
using ProductCatalog.Domain.Enums;
using ProductCatalog.IntegrationTests.Infrastructure;

namespace ProductCatalog.IntegrationTests.Auth;

[Collection(ApiCollection.Name)]
public class AuthorizationTests(ApiFactory factory)
{
    private readonly CatalogApi _api = new(factory);

    [Fact]
    public async Task AnonymousRequest_Returns401()
    {
        var response = await _api.Anonymous().GetAsync("/api/v1/products");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task InvalidToken_Returns401()
    {
        var client = _api.Anonymous();
        client.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", "not-a-jwt");

        var response = await client.GetAsync("/api/v1/products");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task WrongPassword_Returns401WithoutRevealingWhichFieldFailed()
    {
        var unknownUser = await _api.Anonymous().PostAsJsonAsync("/api/v1/auth/login", new { email = "nobody@tests.local", password = "Whatever@123" });
        var wrongPassword = await _api.Anonymous().PostAsJsonAsync("/api/v1/auth/login", new { email = TestUsers.AdminEmail, password = "Wrong@123456" });

        unknownUser.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        wrongPassword.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await unknownUser.ReadProblemAsync()).Detail.Should().Be((await wrongPassword.ReadProblemAsync()).Detail);
    }

    [Fact]
    public async Task Viewer_CanReadButNotWrite()
    {
        var viewer = await _api.ViewerAsync();
        var categoryId = await CatalogApi.GetCategoryIdAsync(viewer, CatalogApi.TShirtsSlug);

        var read = await viewer.GetAsync("/api/v1/products");
        var write = await viewer.PostAsJsonAsync("/api/v1/products", ProductPayloads.TShirt(categoryId, ProductPayloads.UniqueSuffix()));
        var brandWrite = await viewer.PostAsJsonAsync("/api/v1/brands", new { name = "Viewer Brand" });

        read.StatusCode.Should().Be(HttpStatusCode.OK);
        write.StatusCode.Should().Be(HttpStatusCode.Forbidden);
        brandWrite.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Me_ReturnsSignedInUser()
    {
        var viewer = await _api.ViewerAsync();

        var user = await viewer.GetFromJsonAsync<UserResponse>("/api/v1/auth/me", ApiJson.Options);

        user!.Email.Should().Be(TestUsers.ViewerEmail);
        user.Role.Should().Be(UserRole.Viewer);
    }

    [Fact]
    public async Task HealthEndpoint_IsPublic()
    {
        var response = await _api.Anonymous().GetAsync("/health");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }
}
