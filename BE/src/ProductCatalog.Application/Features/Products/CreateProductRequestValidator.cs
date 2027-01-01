using FluentValidation;

namespace ProductCatalog.Application.Features.Products;

public class CreateProductRequestValidator : AbstractValidator<CreateProductRequest>
{
    public CreateProductRequestValidator()
    {
        Include(new ProductDetailsInputValidator());

        RuleFor(x => x.Status).IsInEnum().When(x => x.Status is not null);

        RuleFor(x => x.Variants)
            .NotNull()
            .Must(variants => variants.Count <= ProductRules.MaxVariantsPerRequest)
            .WithMessage($"At most {ProductRules.MaxVariantsPerRequest} variants can be created in one request.")
            .Must(variants => variants
                .Select(v => v.Sku.Trim().ToUpperInvariant())
                .Distinct()
                .Count() == variants.Count)
            .WithMessage("Each variant must have a unique SKU.");

        RuleForEach(x => x.Variants).SetValidator(new CreateVariantRequestValidator());
    }
}
