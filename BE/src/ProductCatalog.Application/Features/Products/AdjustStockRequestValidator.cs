using FluentValidation;

namespace ProductCatalog.Application.Features.Products;

public class AdjustStockRequestValidator : AbstractValidator<AdjustStockRequest>
{
    public AdjustStockRequestValidator()
    {
        RuleFor(x => x.Delta)
            .NotEqual(0)
            .InclusiveBetween(-ProductRules.MaxStockQuantity, ProductRules.MaxStockQuantity);

        RuleFor(x => x.Reason).MaximumLength(200);
    }
}
