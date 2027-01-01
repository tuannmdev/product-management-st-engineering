using Microsoft.EntityFrameworkCore;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Application.Common.Exceptions;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Features.Auth;

public class AuthService(IAppDbContext dbContext, IPasswordHasher passwordHasher, ITokenService tokenService, TimeProvider timeProvider)
{
    public async Task<AuthSession> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await dbContext.Users.FirstOrDefaultAsync(u => u.Email == email, cancellationToken);

        var passwordMatches = passwordHasher.Verify(request.Password, user?.PasswordHash);
        if (user is null || !passwordMatches)
        {
            throw new UnauthorizedException("Invalid email or password.");
        }

        return await IssueSessionAsync(user, Guid.CreateVersion7(), cancellationToken);
    }

    public async Task<AuthSession> RefreshAsync(string? refreshToken, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
        {
            throw new UnauthorizedException("The refresh token is missing.");
        }

        var now = timeProvider.GetUtcNow();
        var tokenHash = tokenService.HashToken(refreshToken);
        var stored = await dbContext.RefreshTokens
            .AsNoTracking()
            .Include(t => t.User)
            .FirstOrDefaultAsync(t => t.TokenHash == tokenHash, cancellationToken)
            ?? throw new UnauthorizedException("The refresh token is invalid.");

        if (stored.RevokedAt is not null)
        {
            await dbContext.RefreshTokens
                .Where(t => t.FamilyId == stored.FamilyId && t.RevokedAt == null)
                .ExecuteUpdateAsync(setters => setters.SetProperty(t => t.RevokedAt, now), cancellationToken);

            throw new UnauthorizedException("The refresh token has already been used. Please sign in again.");
        }

        if (!stored.IsActive(now))
        {
            throw new UnauthorizedException("The refresh token has expired.");
        }

        var replacement = CreateRefreshToken(stored.UserId, stored.FamilyId, now, out var rawToken);

        var revoked = await dbContext.RefreshTokens
            .Where(t => t.Id == stored.Id && t.RevokedAt == null)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(t => t.RevokedAt, now)
                    .SetProperty(t => t.ReplacedByTokenId, replacement.Id),
                cancellationToken);

        if (revoked == 0)
        {
            throw new UnauthorizedException("The refresh token has already been used.");
        }

        dbContext.RefreshTokens.Add(replacement);
        await dbContext.SaveChangesAsync(cancellationToken);

        return CreateSession(stored.User, rawToken, replacement.ExpiresAt);
    }

    public async Task LogoutAsync(string? refreshToken, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
        {
            return;
        }

        var now = timeProvider.GetUtcNow();
        var tokenHash = tokenService.HashToken(refreshToken);

        await dbContext.RefreshTokens
            .Where(t => t.TokenHash == tokenHash && t.RevokedAt == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(t => t.RevokedAt, now), cancellationToken);
    }

    public async Task<UserResponse> GetUserAsync(Guid userId, CancellationToken cancellationToken)
    {
        var user = await dbContext.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken)
            ?? throw new UnauthorizedException("The user no longer exists.");

        return ToResponse(user);
    }

    private async Task<AuthSession> IssueSessionAsync(User user, Guid familyId, CancellationToken cancellationToken)
    {
        var refreshToken = CreateRefreshToken(user.Id, familyId, timeProvider.GetUtcNow(), out var rawToken);

        dbContext.RefreshTokens.Add(refreshToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        return CreateSession(user, rawToken, refreshToken.ExpiresAt);
    }

    private RefreshToken CreateRefreshToken(Guid userId, Guid familyId, DateTimeOffset now, out string rawToken)
    {
        rawToken = tokenService.GenerateRefreshToken();
        return new RefreshToken(userId, tokenService.HashToken(rawToken), familyId, now, now.Add(tokenService.RefreshTokenLifetime));
    }

    private AuthSession CreateSession(User user, string refreshToken, DateTimeOffset refreshTokenExpiresAt)
    {
        var accessToken = tokenService.CreateAccessToken(user);
        var token = new AuthTokenResponse
        {
            AccessToken = accessToken.Value,
            ExpiresAt = accessToken.ExpiresAt,
            User = ToResponse(user)
        };

        return new AuthSession(token, refreshToken, refreshTokenExpiresAt);
    }

    private static UserResponse ToResponse(User user)
    {
        return new UserResponse
        {
            Id = user.Id,
            Email = user.Email,
            DisplayName = user.DisplayName,
            Role = user.Role
        };
    }
}
