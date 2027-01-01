using FluentValidation;
using ProductCatalog.Application.Features.Products.Images;

namespace ProductCatalog.Api.Models;

public class UploadProductImageFormValidator : AbstractValidator<UploadProductImageForm>
{
    public UploadProductImageFormValidator()
    {
        RuleFor(x => x.File)
            .NotNull()
            .WithMessage("A file is required.");

        RuleFor(x => x.File!.Length)
            .GreaterThan(0)
            .WithMessage("The file is empty.")
            .LessThanOrEqualTo(ProductImageRules.MaxFileSizeBytes)
            .WithMessage($"The file must not exceed {ProductImageRules.MaxFileSizeBytes / (1024 * 1024)} MB.")
            .When(x => x.File is not null)
            .OverridePropertyName("file");
    }
}
