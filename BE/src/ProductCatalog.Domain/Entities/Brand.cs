using ProductCatalog.Domain.Common;

namespace ProductCatalog.Domain.Entities;

public class Brand : AuditableEntity, ISoftDeletable
{
    private Brand()
    {
    }

    public Brand(string name, string slug)
    {
        Name = name;
        Slug = slug;
    }

    public string Name { get; private set; } = null!;

    public string Slug { get; private set; } = null!;

    public bool IsDeleted { get; private set; }

    public DateTimeOffset? DeletedAt { get; private set; }

    public uint Version { get; private set; }

    public void Update(string name, string slug)
    {
        Name = name;
        Slug = slug;
    }

    public void Delete(DateTimeOffset timestamp)
    {
        IsDeleted = true;
        DeletedAt = timestamp;
    }
}
