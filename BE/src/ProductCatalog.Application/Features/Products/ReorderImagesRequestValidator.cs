using FluentValidation;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Features.Products;

public class ReorderImagesRequestValidator : AbstractValidator<ReorderImagesRequest>
{
    public ReorderImagesRequestValidator()
    {
        RuleFor(x => x.ImageIds)
            .NotEmpty()
            .Must(ids => ids.Count <= Product.MaxImages)
            .WithMessage($"A product can have at most {Product.MaxImages} images.")
            .Must(ids => ids.Distinct().Count() == ids.Count)
            .WithMessage("Each image can only appear once.");
    }
}
