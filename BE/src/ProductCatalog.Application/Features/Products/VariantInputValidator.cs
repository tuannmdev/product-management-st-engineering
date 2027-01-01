using FluentValidation;

namespace ProductCatalog.Application.Features.Products;

public class VariantInputValidator : AbstractValidator<IVariantInput>
{
    public VariantInputValidator()
    {
        RuleFor(x => x.Sku)
            .NotEmpty()
            .MaximumLength(ProductRules.SkuMaxLength)
            .Matches(ProductRules.SkuPattern)
            .WithMessage("SKU may only contain letters, digits, dots, underscores and hyphens, and must start with a letter or digit.");

        RuleFor(x => x.Price)
            .InclusiveBetween(0, ProductRules.MaxPrice)
            .PrecisionScale(18, 2, true);

        RuleFor(x => x.Options)
            .Must(options => options is null || options.Count <= ProductRules.MaxAttributes)
            .WithMessage($"A variant can have at most {ProductRules.MaxAttributes} options.");
    }
}
