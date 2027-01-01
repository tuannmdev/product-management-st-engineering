namespace ProductCatalog.IntegrationTests.Infrastructure;

public sealed class Problem
{
    public int Status { get; init; }

    public string? Title { get; init; }

    public string? Detail { get; init; }

    public string? Code { get; init; }

    public Dictionary<string, string[]>? Errors { get; init; }
}
