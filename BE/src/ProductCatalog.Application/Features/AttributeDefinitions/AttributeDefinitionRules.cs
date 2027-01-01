namespace ProductCatalog.Application.Features.AttributeDefinitions;

public static class AttributeDefinitionRules
{
    public const string CodePattern = "^[a-z][a-z0-9_]{1,49}$";

    public const int NameMaxLength = 100;

    public const int MaxAllowedValues = 100;

    public const int AllowedValueMaxLength = 100;

    public const int TextValueMaxLength = 500;
}
