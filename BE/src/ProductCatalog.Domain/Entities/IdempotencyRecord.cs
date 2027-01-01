namespace ProductCatalog.Domain.Entities;

public class IdempotencyRecord
{
    private IdempotencyRecord()
    {
    }

    public IdempotencyRecord(string key, Guid userId, string requestHash, DateTimeOffset createdAt, DateTimeOffset expiresAt)
    {
        Key = key;
        UserId = userId;
        RequestHash = requestHash;
        CreatedAt = createdAt;
        ExpiresAt = expiresAt;
    }

    public string Key { get; private set; } = null!;

    public Guid UserId { get; private set; }

    public string RequestHash { get; private set; } = null!;

    public int? StatusCode { get; private set; }

    public string? ResponseBody { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset ExpiresAt { get; private set; }

    public bool IsCompleted => StatusCode is not null;

    public void Complete(int statusCode, string responseBody)
    {
        StatusCode = statusCode;
        ResponseBody = responseBody;
    }
}
