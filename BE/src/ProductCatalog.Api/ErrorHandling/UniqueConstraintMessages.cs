namespace ProductCatalog.Api.ErrorHandling;

public static class UniqueConstraintMessages
{
    private const string DefaultMessage = "A resource with the same unique value already exists.";

    private static readonly Dictionary<string, (string Field, string Message)> Messages = new(StringComparer.Ordinal)
    {
        ["ix_products_slug"] = ("slug", "A product with this slug already exists."),
        ["ix_product_variants_sku"] = ("sku", "A variant with this SKU already exists."),
        ["ix_product_variants_product_id_options_signature"] = ("options", "Another variant of this product already has the same options."),
        ["ix_categories_slug"] = ("slug", "A category with this slug already exists."),
        ["ix_brands_slug"] = ("slug", "A brand with this slug already exists."),
        ["ix_attribute_definitions_code"] = ("code", "An attribute with this code already exists."),
        ["ix_users_email"] = ("email", "A user with this email already exists.")
    };

    public static (string? Field, string Message) Describe(string? constraintName)
    {
        return constraintName is not null && Messages.TryGetValue(constraintName, out var entry)
            ? (entry.Field, entry.Message)
            : (null, DefaultMessage);
    }
}
