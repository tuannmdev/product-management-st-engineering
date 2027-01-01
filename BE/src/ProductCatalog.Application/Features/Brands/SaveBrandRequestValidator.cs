using FluentValidation;
using ProductCatalog.Application.Common;

namespace ProductCatalog.Application.Features.Brands;

public class SaveBrandRequestValidator : AbstractValidator<SaveBrandRequest>
{
    public const int NameMaxLength = 100;

    public const int SlugMaxLength = 120;

    public SaveBrandRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(NameMaxLength);

        RuleFor(x => x.Slug)
            .MaximumLength(SlugMaxLength)
            .Matches(SlugGenerator.Pattern)
            .WithMessage("Slug may only contain lowercase letters, digits and single hyphens.")
            .When(x => x.Slug is not null);
    }
}
