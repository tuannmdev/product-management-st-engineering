namespace ProductCatalog.Infrastructure.Persistence.Seeding;

public sealed class SeedOptions
{
    public const string SectionName = "Seed";

    public bool Enabled { get; init; }

    public bool IncludeSampleProducts { get; init; } = true;

    public string AdminEmail { get; init; } = string.Empty;

    public string AdminPassword { get; init; } = string.Empty;

    public string ViewerEmail { get; init; } = string.Empty;

    public string ViewerPassword { get; init; } = string.Empty;
}
