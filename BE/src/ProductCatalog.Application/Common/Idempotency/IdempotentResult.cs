namespace ProductCatalog.Application.Common.Idempotency;

public sealed class IdempotentResult<T>
{
    public IdempotentResult(T value, bool isReplay)
    {
        Value = value;
        IsReplay = isReplay;
    }

    public T Value { get; }

    public bool IsReplay { get; }
}
