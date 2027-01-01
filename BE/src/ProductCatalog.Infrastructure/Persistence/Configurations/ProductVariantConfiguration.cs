using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Infrastructure.Persistence.Configurations;

public class ProductVariantConfiguration : IEntityTypeConfiguration<ProductVariant>
{
    public void Configure(EntityTypeBuilder<ProductVariant> builder)
    {
        builder.ToTable("product_variants", t =>
        {
            t.HasCheckConstraint("ck_product_variants_price", "price >= 0");
            t.HasCheckConstraint("ck_product_variants_stock_quantity", "stock_quantity >= 0");
        });

        builder.HasKey(v => v.Id);
        builder.Property(v => v.Id).ValueGeneratedNever();

        builder.Property(v => v.Sku).HasMaxLength(64).IsRequired();
        builder.Property(v => v.Price).HasPrecision(18, 2);
        builder.Property(v => v.Options).HasColumnType("jsonb").IsRequired();
        builder.Property(v => v.Version).IsRowVersion();

        builder.Property<string>("OptionsSignature")
            .HasComputedColumnSql("options::text", stored: true);

        builder.HasIndex(v => v.Sku).IsUnique().HasFilter("is_deleted = false");
        builder.HasIndex("ProductId", "OptionsSignature").IsUnique().HasFilter("is_deleted = false");

        builder.HasQueryFilter(v => !v.IsDeleted);
    }
}
