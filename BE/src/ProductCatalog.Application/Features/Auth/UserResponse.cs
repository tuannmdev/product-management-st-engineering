using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Application.Features.Auth;

public sealed class UserResponse
{
    public Guid Id { get; init; }

    public string Email { get; init; } = string.Empty;

    public string DisplayName { get; init; } = string.Empty;

    public UserRole Role { get; init; }
}
