using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Application.Features.Brands;

public static class BrandMappings
{
    public static BrandResponse ToResponse(this Brand brand)
    {
        return new BrandResponse
        {
            Id = brand.Id,
            Name = brand.Name,
            Slug = brand.Slug,
            Version = brand.Version
        };
    }
}
