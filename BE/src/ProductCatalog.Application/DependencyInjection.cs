using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using ProductCatalog.Application.Common.Idempotency;
using ProductCatalog.Application.Features.AttributeDefinitions;
using ProductCatalog.Application.Features.Auth;
using ProductCatalog.Application.Features.Brands;
using ProductCatalog.Application.Features.Categories;
using ProductCatalog.Application.Features.Products;

namespace ProductCatalog.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly);

        services.AddScoped<IdempotencyService>();
        services.AddScoped<AuthService>();
        services.AddScoped<AttributeDefinitionService>();
        services.AddScoped<BrandService>();
        services.AddScoped<CategoryService>();
        services.AddScoped<ProductCacheInvalidator>();
        services.AddScoped<ProductService>();
        services.AddScoped<ProductVariantService>();
        services.AddScoped<ProductImageService>();

        return services;
    }
}
