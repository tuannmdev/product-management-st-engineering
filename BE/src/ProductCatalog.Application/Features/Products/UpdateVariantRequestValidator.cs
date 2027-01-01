using FluentValidation;

namespace ProductCatalog.Application.Features.Products;

public class UpdateVariantRequestValidator : AbstractValidator<UpdateVariantRequest>
{
    public UpdateVariantRequestValidator()
    {
        Include(new VariantInputValidator());
    }
}
