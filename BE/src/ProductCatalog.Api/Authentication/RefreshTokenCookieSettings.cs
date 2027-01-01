using Microsoft.AspNetCore.Http;

namespace ProductCatalog.Api.Authentication;

public sealed class RefreshTokenCookieSettings
{
    public const string SectionName = "Auth:RefreshCookie";

    public string Name { get; init; } = "refresh_token";

    public string Path { get; init; } = "/api/v1/auth";

    public bool Secure { get; init; } = true;

    public SameSiteMode SameSite { get; init; } = SameSiteMode.Strict;
}
