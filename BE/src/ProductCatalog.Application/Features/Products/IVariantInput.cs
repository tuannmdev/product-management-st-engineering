using System.Text.Json;

namespace ProductCatalog.Application.Features.Products;

public interface IVariantInput
{
    string Sku { get; }

    decimal Price { get; }

    Dictionary<string, JsonElement>? Options { get; }
}
