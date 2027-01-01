using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace ProductCatalog.Application.Common;

public static partial class SlugGenerator
{
    public const string Pattern = "^[a-z0-9]+(?:-[a-z0-9]+)*$";

    public static string Generate(string value, int maxLength)
    {
        var normalized = value.Trim().ToLowerInvariant()
            .Replace('đ', 'd')
            .Normalize(NormalizationForm.FormD);

        var builder = new StringBuilder(normalized.Length);
        foreach (var character in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(character) != UnicodeCategory.NonSpacingMark)
            {
                builder.Append(character);
            }
        }

        var slug = NonAlphanumeric().Replace(builder.ToString(), "-").Trim('-');
        if (slug.Length > maxLength)
        {
            slug = slug[..maxLength].TrimEnd('-');
        }

        return slug;
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NonAlphanumeric();
}
