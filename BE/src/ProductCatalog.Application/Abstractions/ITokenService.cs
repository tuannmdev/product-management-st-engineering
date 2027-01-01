using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Abstractions;

public interface ITokenService
{
    TimeSpan RefreshTokenLifetime { get; }

    AccessToken CreateAccessToken(User user);

    string GenerateRefreshToken();

    string HashToken(string token);
}
