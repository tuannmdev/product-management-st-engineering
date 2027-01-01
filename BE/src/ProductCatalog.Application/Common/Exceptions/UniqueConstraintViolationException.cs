namespace ProductCatalog.Application.Common.Exceptions;

public class UniqueConstraintViolationException : ConflictException
{
    public UniqueConstraintViolationException(string? constraintName, Exception innerException)
        : base("unique_violation", "A resource with the same unique value already exists.", innerException)
    {
        ConstraintName = constraintName;
    }

    public string? ConstraintName { get; }
}
