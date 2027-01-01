namespace ProductCatalog.Domain.Common;

public abstract class AuditableEntity : Entity
{
    public DateTimeOffset CreatedAt { get; private set; }

    public Guid? CreatedBy { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public Guid? UpdatedBy { get; private set; }

    public void MarkCreated(DateTimeOffset timestamp, Guid? userId)
    {
        CreatedAt = timestamp;
        CreatedBy = userId;
        UpdatedAt = timestamp;
        UpdatedBy = userId;
    }

    public void MarkUpdated(DateTimeOffset timestamp, Guid? userId)
    {
        UpdatedAt = timestamp;
        UpdatedBy = userId;
    }
}
