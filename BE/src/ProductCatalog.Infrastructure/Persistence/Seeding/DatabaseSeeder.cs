using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using ProductCatalog.Application.Abstractions;
using ProductCatalog.Domain.Entities;
using ProductCatalog.Domain.Enums;

namespace ProductCatalog.Infrastructure.Persistence.Seeding;

public class DatabaseSeeder(AppDbContext dbContext, IPasswordHasher passwordHasher, IOptions<SeedOptions> options, ILogger<DatabaseSeeder> logger)
{
    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        if (await dbContext.Users.AnyAsync(cancellationToken))
        {
            return;
        }

        var settings = options.Value;
        dbContext.Users.Add(new User(settings.AdminEmail, "Catalog Admin", passwordHasher.Hash(settings.AdminPassword), UserRole.Admin));
        dbContext.Users.Add(new User(settings.ViewerEmail, "Catalog Viewer", passwordHasher.Hash(settings.ViewerPassword), UserRole.Viewer));

        if (settings.IncludeSampleProducts)
        {
            SeedCatalog();
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Seeded initial users{SampleData}", settings.IncludeSampleProducts ? " and sample catalog" : string.Empty);
    }

    private void SeedCatalog()
    {
        var size = Attribute("size", "Size", AttributeDataType.Enum, ["XS", "S", "M", "L", "XL", "XXL"], true);
        var color = Attribute("color", "Color", AttributeDataType.Enum, ["Black", "White", "Navy", "Grey", "Beige", "Red", "Blue", "Green"], true);
        var shoeSize = Attribute("shoe_size", "Shoe size", AttributeDataType.Enum, ["38", "39", "40", "41", "42", "43", "44"], true);
        var material = Attribute("material", "Material", AttributeDataType.Enum, ["Cotton", "Linen", "Polyester", "Wool", "Denim", "Leather", "Canvas", "Silk"], false);
        var fit = Attribute("fit", "Fit", AttributeDataType.Enum, ["Slim", "Regular", "Relaxed", "Oversized"], false);
        var season = Attribute("season", "Season", AttributeDataType.Enum, ["Spring/Summer", "Fall/Winter", "All Season"], false);
        var care = Attribute("care_instructions", "Care instructions", AttributeDataType.Text, null, false);
        var sustainable = Attribute("is_sustainable", "Sustainable material", AttributeDataType.Boolean, null, false);
        var weight = Attribute("weight_grams", "Weight (grams)", AttributeDataType.Number, null, false);

        var men = Category("Men", "men", null);
        var women = Category("Women", "women", null);
        var shoes = Category("Shoes", "shoes", null);
        var accessories = Category("Accessories", "accessories", null);

        var tees = Category("T-Shirts", "men-t-shirts", men, (size, false), (color, false), (material, true), (fit, false), (care, false), (sustainable, false));
        var shirts = Category("Shirts", "men-shirts", men, (size, false), (color, false), (material, true), (fit, false), (care, false));
        var jeans = Category("Jeans", "men-jeans", men, (size, false), (color, false), (material, true), (fit, false));
        var dresses = Category("Dresses", "women-dresses", women, (size, false), (color, false), (material, true), (season, false));
        Category("Tops", "women-tops", women, (size, false), (color, false), (material, true), (fit, false));
        var sneakers = Category("Sneakers", "sneakers", shoes, (shoeSize, false), (color, false), (material, true), (weight, false));
        var bags = Category("Bags", "bags", accessories, (color, false), (material, true), (weight, false));

        var urbanLoom = Brand("Urban Loom", "urban-loom");
        var saigonThread = Brand("Saigon Thread", "saigon-thread");
        var northwind = Brand("Northwind Apparel", "northwind-apparel");
        var lumen = Brand("Lumen Studio", "lumen-studio");

        var tee = Product("Essential Crew Neck Tee", "essential-crew-neck-tee", "Soft everyday tee made from combed cotton.", tees, urbanLoom, 199000,
            """{"material":"Cotton","fit":"Regular","care_instructions":"Machine wash cold, tumble dry low","is_sustainable":true}""");
        AddVariants(tee, "TEE-CREW", 199000, 24, Combine(("size", ["S", "M", "L"]), ("color", ["Black", "White"])));
        tee.ChangeStatus(ProductStatus.Active);

        var oxford = Product("Slim Fit Oxford Shirt", "slim-fit-oxford-shirt", "Breathable oxford weave with a button-down collar.", shirts, northwind, 459000,
            """{"material":"Cotton","fit":"Slim"}""");
        AddVariants(oxford, "SHIRT-OXF", 459000, 15, Combine(("size", ["M", "L"]), ("color", ["White", "Blue"])));
        oxford.ChangeStatus(ProductStatus.Active);

        var denim = Product("Straight Leg Jeans", "straight-leg-jeans", "Mid-rise jeans in rigid selvedge denim.", jeans, saigonThread, 650000,
            """{"material":"Denim","fit":"Regular"}""");
        AddVariants(denim, "JEANS-STR", 650000, 10, Combine(("size", ["M", "L", "XL"]), ("color", ["Blue"])));
        denim.ChangeStatus(ProductStatus.Active);

        var dress = Product("Linen Midi Dress", "linen-midi-dress", "Relaxed midi dress cut from washed linen.", dresses, lumen, 890000,
            """{"material":"Linen","season":"Spring/Summer"}""");
        AddVariants(dress, "DRESS-LIN", 890000, 8, Combine(("size", ["S", "M"]), ("color", ["Beige", "Navy"])));
        dress.ChangeStatus(ProductStatus.Active);

        var sneaker = Product("Canvas Low-Top Sneakers", "canvas-low-top-sneakers", "Classic vulcanised sneakers with a canvas upper.", sneakers, urbanLoom, 750000,
            """{"material":"Canvas","weight_grams":620}""");
        AddVariants(sneaker, "SNKR-CNV", 750000, 12, Combine(("shoe_size", ["39", "40", "41", "42"]), ("color", ["White"])));
        sneaker.ChangeStatus(ProductStatus.Active);

        var bag = Product("Leather Crossbody Bag", "leather-crossbody-bag", "Compact crossbody bag in full-grain leather.", bags, lumen, 1290000,
            """{"material":"Leather","weight_grams":480}""");
        AddVariants(bag, "BAG-XBD", 1290000, 5, Combine(("color", ["Black", "Beige"])));
    }

    private AttributeDefinition Attribute(string code, string name, AttributeDataType dataType, string[]? allowedValues, bool isVariantAxis)
    {
        var definition = new AttributeDefinition(code, name, dataType, allowedValues, isVariantAxis);
        dbContext.AttributeDefinitions.Add(definition);
        return definition;
    }

    private Category Category(string name, string slug, Category? parent, params (AttributeDefinition Definition, bool IsRequired)[] attributes)
    {
        var category = new Category(name, slug, parent?.Id);
        category.SetAttributes(attributes
            .Select((a, index) => new CategoryAttributeAssignment(a.Definition.Id, a.IsRequired, index))
            .ToList());

        dbContext.Categories.Add(category);
        return category;
    }

    private Brand Brand(string name, string slug)
    {
        var brand = new Brand(name, slug);
        dbContext.Brands.Add(brand);
        return brand;
    }

    private Product Product(string name, string slug, string description, Category category, Brand brand, decimal price, string attributes)
    {
        var product = new Product(name, slug, description, category.Id, brand.Id, price, "VND", JsonDocument.Parse(attributes));
        dbContext.Products.Add(product);
        return product;
    }

    private static void AddVariants(Product product, string skuPrefix, decimal price, int stock, IEnumerable<IReadOnlyList<(string Code, string Value)>> combinations)
    {
        foreach (var combination in combinations)
        {
            var sku = $"{skuPrefix}-{string.Join("-", combination.Select(c => c.Value.ToUpperInvariant()))}";
            var options = JsonSerializer.Serialize(combination.ToDictionary(c => c.Code, c => c.Value));
            product.AddVariant(sku, price, stock, JsonDocument.Parse(options));
        }
    }

    private static IEnumerable<IReadOnlyList<(string Code, string Value)>> Combine(params (string Code, string[] Values)[] axes)
    {
        IEnumerable<IReadOnlyList<(string Code, string Value)>> combinations = [[]];

        foreach (var axis in axes)
        {
            combinations = combinations
                .SelectMany(existing => axis.Values.Select(value => (IReadOnlyList<(string Code, string Value)>)[.. existing, (axis.Code, value)]))
                .ToList();
        }

        return combinations;
    }
}
