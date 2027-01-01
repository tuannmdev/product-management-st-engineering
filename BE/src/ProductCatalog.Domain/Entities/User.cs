using ProductCatalog.Domain.Common;
using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Domain.Entities;

public class User : AuditableEntity
{
    private User()
    {
    }

    public User(string email, string displayName, string passwordHash, UserRole role)
    {
        Email = email.Trim().ToLowerInvariant();
        DisplayName = displayName;
        PasswordHash = passwordHash;
        Role = role;
    }

    public string Email { get; private set; } = null!;

    public string DisplayName { get; private set; } = null!;

    public string PasswordHash { get; private set; } = null!;

    public UserRole Role { get; private set; }
}
