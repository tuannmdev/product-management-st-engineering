using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using ProductCatalog.Api.Authentication;
using ProductCatalog.Api.Extensions;
using ProductCatalog.Api.Http;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Application.Common.Exceptions;
using ProductCatalog.Application.Features.Auth;

namespace ProductCatalog.Api.Controllers;

[Route(ApiRoutes.Prefix + "/auth")]
public class AuthController(AuthService authService, ICurrentUser currentUser, IOptions<RefreshTokenCookieSettings> cookieSettings) : ApiControllerBase
{
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingExtensions.AuthPolicy)]
    [ProducesResponseType<AuthTokenResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<AuthTokenResponse>> Login(LoginRequest request, CancellationToken cancellationToken)
    {
        var session = await authService.LoginAsync(request, cancellationToken);
        WriteRefreshCookie(session);
        return Ok(session.Token);
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitingExtensions.AuthPolicy)]
    [ProducesResponseType<AuthTokenResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<AuthTokenResponse>> Refresh(CancellationToken cancellationToken)
    {
        try
        {
            var session = await authService.RefreshAsync(ReadRefreshCookie(), cancellationToken);
            WriteRefreshCookie(session);
            return Ok(session.Token);
        }
        catch (UnauthorizedException)
        {
            DeleteRefreshCookie();
            throw;
        }
    }

    [HttpPost("logout")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Logout(CancellationToken cancellationToken)
    {
        await authService.LogoutAsync(ReadRefreshCookie(), cancellationToken);
        DeleteRefreshCookie();
        return NoContent();
    }

    [HttpGet("me")]
    [ProducesResponseType<UserResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<UserResponse>> Me(CancellationToken cancellationToken)
    {
        var userId = currentUser.UserId ?? throw new UnauthorizedException("An authenticated user is required.");
        return Ok(await authService.GetUserAsync(userId, cancellationToken));
    }

    private string? ReadRefreshCookie()
    {
        return Request.Cookies[cookieSettings.Value.Name];
    }

    private void WriteRefreshCookie(AuthSession session)
    {
        Response.Cookies.Append(cookieSettings.Value.Name, session.RefreshToken, CreateCookieOptions(session.RefreshTokenExpiresAt));
    }

    private void DeleteRefreshCookie()
    {
        Response.Cookies.Delete(cookieSettings.Value.Name, CreateCookieOptions(null));
    }

    private CookieOptions CreateCookieOptions(DateTimeOffset? expires)
    {
        var settings = cookieSettings.Value;
        return new CookieOptions
        {
            HttpOnly = true,
            Secure = settings.Secure,
            SameSite = settings.SameSite,
            Path = settings.Path,
            Expires = expires,
            IsEssential = true
        };
    }
}
