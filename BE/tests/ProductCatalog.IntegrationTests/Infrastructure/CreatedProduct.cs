using ProductCatalog.Application.Features.Products;

namespace ProductCatalog.IntegrationTests.Infrastructure;

public sealed record CreatedProduct(ProductDetailsResponse Product, string ETag);
