namespace ProductCatalog.Application.Features.Auth;

public sealed class AuthTokenResponse
{
    public string AccessToken { get; init; } = string.Empty;

    public string TokenType { get; init; } = "Bearer";

    public DateTimeOffset ExpiresAt { get; init; }

    public UserResponse User { get; init; } = new();
}
