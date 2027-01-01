namespace ProductCatalog.Application.Abstractions;

public sealed class AccessToken
{
    public AccessToken(string value, DateTimeOffset expiresAt)
    {
        Value = value;
        ExpiresAt = expiresAt;
    }

    public string Value { get; }

    public DateTimeOffset ExpiresAt { get; }
}
