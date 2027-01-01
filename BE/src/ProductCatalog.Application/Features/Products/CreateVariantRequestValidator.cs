using FluentValidation;

namespace ProductCatalog.Application.Features.Products;

public class CreateVariantRequestValidator : AbstractValidator<CreateVariantRequest>
{
    public CreateVariantRequestValidator()
    {
        Include(new VariantInputValidator());

        RuleFor(x => x.StockQuantity).InclusiveBetween(0, ProductRules.MaxStockQuantity);
    }
}
