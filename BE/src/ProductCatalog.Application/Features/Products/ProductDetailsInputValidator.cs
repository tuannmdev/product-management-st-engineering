using FluentValidation;
using ProductCatalog.Application.Common;

namespace ProductCatalog.Application.Features.Products;

public class ProductDetailsInputValidator : AbstractValidator<IProductDetailsInput>
{
    public ProductDetailsInputValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(ProductRules.NameMaxLength);

        RuleFor(x => x.Slug)
            .MaximumLength(ProductRules.SlugMaxLength)
            .Matches(SlugGenerator.Pattern)
            .WithMessage("Slug may only contain lowercase letters, digits and single hyphens.")
            .When(x => x.Slug is not null);

        RuleFor(x => x.Description).MaximumLength(ProductRules.DescriptionMaxLength);

        RuleFor(x => x.CategoryId).NotEmpty();

        RuleFor(x => x.BrandId)
            .NotEqual(Guid.Empty)
            .When(x => x.BrandId is not null);

        RuleFor(x => x.BasePrice)
            .InclusiveBetween(0, ProductRules.MaxPrice)
            .PrecisionScale(18, 2, true);

        RuleFor(x => x.Currency)
            .Matches(ProductRules.CurrencyPattern)
            .WithMessage("Currency must be a 3-letter ISO 4217 code.")
            .When(x => x.Currency is not null);

        RuleFor(x => x.Attributes)
            .Must(attributes => attributes is null || attributes.Count <= ProductRules.MaxAttributes)
            .WithMessage($"A product can have at most {ProductRules.MaxAttributes} attributes.");
    }
}
