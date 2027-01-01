using FluentValidation;

namespace ProductCatalog.Application.Features.AttributeDefinitions;

public class UpdateAttributeDefinitionRequestValidator : AbstractValidator<UpdateAttributeDefinitionRequest>
{
    public UpdateAttributeDefinitionRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(AttributeDefinitionRules.NameMaxLength);

        RuleFor(x => x.AllowedValues)
            .Must(values => values is null || values.Count <= AttributeDefinitionRules.MaxAllowedValues)
            .WithMessage($"An attribute can have at most {AttributeDefinitionRules.MaxAllowedValues} allowed values.");

        RuleForEach(x => x.AllowedValues)
            .NotEmpty()
            .MaximumLength(AttributeDefinitionRules.AllowedValueMaxLength);
    }
}
