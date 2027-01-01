using System.Globalization;

namespace ProductCatalog.Api.Http;

public static class EntityTagHeader
{
    private const string WeakPrefix = "W/";

    public static string Format(uint version)
    {
        return $"\"{version.ToString(CultureInfo.InvariantCulture)}\"";
    }

    public static bool TryParse(string? value, out uint version)
    {
        version = 0;
        if (string.IsNullOrWhiteSpace(value))
        {
            return false;
        }

        var tag = value.Trim();
        if (tag.StartsWith(WeakPrefix, StringComparison.Ordinal))
        {
            tag = tag[WeakPrefix.Length..];
        }

        return tag.Length > 2
            && tag[0] == '"'
            && tag[^1] == '"'
            && uint.TryParse(tag[1..^1], NumberStyles.None, CultureInfo.InvariantCulture, out version);
    }
}
