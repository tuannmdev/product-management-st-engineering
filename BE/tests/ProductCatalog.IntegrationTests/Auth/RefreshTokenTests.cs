using System.Net;
using System.Net.Http.Json;
using ProductCatalog.Application.Features.Auth;
using ProductCatalog.IntegrationTests.Infrastructure;

namespace ProductCatalog.IntegrationTests.Auth;

[Collection(ApiCollection.Name)]
public class RefreshTokenTests(ApiFactory factory)
{
    private const string CookieName = "refresh_token";

    private readonly CatalogApi _api = new(factory);

    [Fact]
    public async Task Login_SetsHttpOnlyRefreshCookieScopedToAuthPath()
    {
        var response = await LoginAsync();

        var cookie = response.Headers.GetValues("Set-Cookie").Single(c => c.StartsWith(CookieName + "=", StringComparison.Ordinal));
        cookie.Should().ContainEquivalentOf("httponly");
        cookie.Should().ContainEquivalentOf("path=/api/v1/auth");
        cookie.Should().ContainEquivalentOf("samesite=strict");
    }

    [Fact]
    public async Task Refresh_RotatesTokenAndIssuesNewAccessToken()
    {
        var original = ReadRefreshToken(await LoginAsync());

        var refreshed = await RefreshAsync(original);

        refreshed.StatusCode.Should().Be(HttpStatusCode.OK);
        (await refreshed.ReadAsAsync<AuthTokenResponse>()).AccessToken.Should().NotBeNullOrEmpty();
        ReadRefreshToken(refreshed).Should().NotBe(original);
    }

    [Fact]
    public async Task ReusingRotatedToken_RevokesWholeFamily()
    {
        var original = ReadRefreshToken(await LoginAsync());
        var rotated = ReadRefreshToken(await RefreshAsync(original));

        var reuse = await RefreshAsync(original);
        var afterReuse = await RefreshAsync(rotated);

        reuse.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        afterReuse.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Logout_RevokesRefreshToken()
    {
        var token = ReadRefreshToken(await LoginAsync());
        using var logout = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/logout");
        logout.Headers.Add("Cookie", $"{CookieName}={token}");

        var logoutResponse = await _api.WithoutCookies().SendAsync(logout);
        var refresh = await RefreshAsync(token);

        logoutResponse.StatusCode.Should().Be(HttpStatusCode.NoContent);
        refresh.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task RefreshWithoutCookie_Returns401()
    {
        var response = await _api.WithoutCookies().PostAsync("/api/v1/auth/refresh", null);

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    private Task<HttpResponseMessage> LoginAsync()
    {
        return _api.WithoutCookies().PostAsJsonAsync("/api/v1/auth/login", new { email = TestUsers.ViewerEmail, password = TestUsers.ViewerPassword });
    }

    private async Task<HttpResponseMessage> RefreshAsync(string token)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/auth/refresh");
        request.Headers.Add("Cookie", $"{CookieName}={token}");
        return await _api.WithoutCookies().SendAsync(request);
    }

    private static string ReadRefreshToken(HttpResponseMessage response)
    {
        var cookie = response.Headers.GetValues("Set-Cookie").Single(c => c.StartsWith(CookieName + "=", StringComparison.Ordinal));
        return cookie[(CookieName.Length + 1)..cookie.IndexOf(';', StringComparison.Ordinal)];
    }
}
