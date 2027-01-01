namespace ProductCatalog.Application.Common.Exceptions;

public class IdempotencyKeyReuseException : Exception
{
    public IdempotencyKeyReuseException()
        : base("The idempotency key has already been used with a different request payload.")
    {
    }
}
