using FluentValidation;

namespace ProductCatalog.Application.Features.Products;

public class UpdateProductRequestValidator : AbstractValidator<UpdateProductRequest>
{
    public UpdateProductRequestValidator()
    {
        Include(new ProductDetailsInputValidator());
    }
}
