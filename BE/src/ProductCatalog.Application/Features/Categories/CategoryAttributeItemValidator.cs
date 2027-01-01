using FluentValidation;

namespace ProductCatalog.Application.Features.Categories;

public class CategoryAttributeItemValidator : AbstractValidator<CategoryAttributeItem>
{
    public CategoryAttributeItemValidator()
    {
        RuleFor(x => x.AttributeDefinitionId).NotEmpty();
        RuleFor(x => x.DisplayOrder).InclusiveBetween(0, 1000);
    }
}
