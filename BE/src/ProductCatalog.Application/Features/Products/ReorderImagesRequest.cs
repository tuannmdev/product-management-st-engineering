namespace ProductCatalog.Application.Features.Products;

public sealed class ReorderImagesRequest
{
    public List<Guid> ImageIds { get; init; } = [];
}
