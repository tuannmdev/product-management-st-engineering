using FluentValidation;

namespace ProductCatalog.Application.Features.Categories;

public class SetCategoryAttributesRequestValidator : AbstractValidator<SetCategoryAttributesRequest>
{
    public const int MaxAttributes = 50;

    public SetCategoryAttributesRequestValidator()
    {
        RuleFor(x => x.Attributes)
            .NotNull()
            .Must(items => items.Count <= MaxAttributes)
            .WithMessage($"A category can have at most {MaxAttributes} attributes.")
            .Must(items => items.Select(i => i.AttributeDefinitionId).Distinct().Count() == items.Count)
            .WithMessage("Each attribute can only be assigned once.");

        RuleForEach(x => x.Attributes).SetValidator(new CategoryAttributeItemValidator());
    }
}
