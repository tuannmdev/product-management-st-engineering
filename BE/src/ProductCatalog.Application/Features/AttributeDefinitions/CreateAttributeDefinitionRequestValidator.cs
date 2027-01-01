using FluentValidation;
using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Application.Features.AttributeDefinitions;

public class CreateAttributeDefinitionRequestValidator : AbstractValidator<CreateAttributeDefinitionRequest>
{
    public CreateAttributeDefinitionRequestValidator()
    {
        RuleFor(x => x.Code)
            .NotEmpty()
            .Matches(AttributeDefinitionRules.CodePattern)
            .WithMessage("Code must start with a letter and contain only lowercase letters, digits and underscores (2-50 characters).");

        RuleFor(x => x.Name).NotEmpty().MaximumLength(AttributeDefinitionRules.NameMaxLength);

        RuleFor(x => x.DataType).NotNull().IsInEnum();

        RuleFor(x => x.AllowedValues)
            .NotEmpty()
            .When(x => x.DataType == AttributeDataType.Enum)
            .WithMessage("An enum attribute must define at least one allowed value.");

        RuleFor(x => x.AllowedValues)
            .Must(values => values is null || values.Count <= AttributeDefinitionRules.MaxAllowedValues)
            .WithMessage($"An attribute can have at most {AttributeDefinitionRules.MaxAllowedValues} allowed values.");

        RuleForEach(x => x.AllowedValues)
            .NotEmpty()
            .MaximumLength(AttributeDefinitionRules.AllowedValueMaxLength);

        RuleFor(x => x.IsVariantAxis)
            .Equal(false)
            .When(x => x.DataType != AttributeDataType.Enum)
            .WithMessage("Only enum attributes can be used as a variant axis.");
    }
}
