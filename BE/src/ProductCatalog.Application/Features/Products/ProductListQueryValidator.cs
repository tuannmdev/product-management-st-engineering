using FluentValidation;

namespace ProductCatalog.Application.Features.Products;

public class ProductListQueryValidator : AbstractValidator<ProductListQuery>
{
    public ProductListQueryValidator()
    {
        RuleFor(x => x.Page).GreaterThanOrEqualTo(1);

        RuleFor(x => x.PageSize).InclusiveBetween(1, ProductRules.MaxPageSize);

        RuleFor(x => x.Search).MaximumLength(ProductRules.SearchMaxLength);

        RuleFor(x => x.Status).IsInEnum().When(x => x.Status is not null);

        RuleFor(x => x.MinPrice).GreaterThanOrEqualTo(0).When(x => x.MinPrice is not null);

        RuleFor(x => x.MaxPrice)
            .GreaterThanOrEqualTo(x => x.MinPrice ?? 0)
            .When(x => x.MaxPrice is not null)
            .WithMessage("'Max Price' must be greater than or equal to 'Min Price'.");

        RuleFor(x => x.Sort)
            .Must(sort => ProductRules.SortOptions.Contains(sort!))
            .When(x => x.Sort is not null)
            .WithMessage($"Sort must be one of: {string.Join(", ", ProductRules.SortOptions)}.");

        RuleFor(x => x.Attributes)
            .Must(attributes => attributes is null || attributes.Count <= ProductRules.MaxAttributeFilters)
            .WithMessage($"At most {ProductRules.MaxAttributeFilters} attribute filters are supported.");
    }
}
