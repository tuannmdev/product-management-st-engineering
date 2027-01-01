namespace ProductCatalog.Api.Extensions;

public sealed class RateLimitingSettings
{
    public const string SectionName = "RateLimiting";

    public int PermitLimit { get; init; } = 300;

    public int WindowSeconds { get; init; } = 60;

    public int AuthPermitLimit { get; init; } = 10;
}
