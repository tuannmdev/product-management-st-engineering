using ProductCatalog.Application.Abstractions;

namespace ProductCatalog.Infrastructure.Security;

public class BcryptPasswordHasher : IPasswordHasher
{
    private const int WorkFactor = 11;

    private static readonly Lazy<string> TimingSafeHash = new(() => BCrypt.Net.BCrypt.HashPassword(Guid.NewGuid().ToString("N"), WorkFactor));

    public string Hash(string password)
    {
        return BCrypt.Net.BCrypt.HashPassword(password, WorkFactor);
    }

    public bool Verify(string password, string? passwordHash)
    {
        if (passwordHash is null)
        {
            BCrypt.Net.BCrypt.Verify(password, TimingSafeHash.Value);
            return false;
        }

        return BCrypt.Net.BCrypt.Verify(password, passwordHash);
    }
}
