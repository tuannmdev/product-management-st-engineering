using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProductCatalog.Domain.Entities;

namespace ProductCatalog.Infrastructure.Persistence.Configurations;

public class CategoryAttributeConfiguration : IEntityTypeConfiguration<CategoryAttribute>
{
    public void Configure(EntityTypeBuilder<CategoryAttribute> builder)
    {
        builder.ToTable("category_attributes");

        builder.HasKey(a => new { a.CategoryId, a.AttributeDefinitionId });

        builder.HasOne(a => a.AttributeDefinition)
            .WithMany()
            .HasForeignKey(a => a.AttributeDefinitionId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(a => a.AttributeDefinitionId);
    }
}
