using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Application.Features.Products;

public sealed class ChangeProductStatusRequest
{
    public ProductStatus? Status { get; init; }
}
