using FluentValidation;
using ProductCatalog.Application.Common;

namespace ProductCatalog.Application.Features.Categories;

public class SaveCategoryRequestValidator : AbstractValidator<SaveCategoryRequest>
{
    public const int NameMaxLength = 100;

    public const int SlugMaxLength = 120;

    public SaveCategoryRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(NameMaxLength);

        RuleFor(x => x.Slug)
            .MaximumLength(SlugMaxLength)
            .Matches(SlugGenerator.Pattern)
            .WithMessage("Slug may only contain lowercase letters, digits and single hyphens.")
            .When(x => x.Slug is not null);

        RuleFor(x => x.ParentId)
            .NotEqual(Guid.Empty)
            .When(x => x.ParentId is not null);
    }
}
