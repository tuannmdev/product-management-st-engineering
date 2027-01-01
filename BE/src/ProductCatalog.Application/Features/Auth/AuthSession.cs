namespace ProductCatalog.Application.Features.Auth;

public sealed class AuthSession
{
    public AuthSession(AuthTokenResponse token, string refreshToken, DateTimeOffset refreshTokenExpiresAt)
    {
        Token = token;
        RefreshToken = refreshToken;
        RefreshTokenExpiresAt = refreshTokenExpiresAt;
    }

    public AuthTokenResponse Token { get; }

    public string RefreshToken { get; }

    public DateTimeOffset RefreshTokenExpiresAt { get; }
}
