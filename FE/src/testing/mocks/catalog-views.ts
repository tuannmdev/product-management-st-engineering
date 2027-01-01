import type { MockCategory, MockImage, MockProduct, MockVariant } from "./catalog-seed";
import { db } from "./db";

export const toCategoryAttributes = (category: MockCategory) =>
  [...category.attributes]
    .sort((left, right) => left.displayOrder - right.displayOrder)
    .flatMap((assignment) => {
      const definition = db.attributeDefinitions.find(
        (item) => item.id === assignment.attributeDefinitionId,
      );
      if (!definition) {
        return [];
      }
      return [
        {
          attributeDefinitionId: definition.id,
          code: definition.code,
          name: definition.name,
          dataType: definition.dataType,
          allowedValues: definition.allowedValues,
          isVariantAxis: definition.isVariantAxis,
          isRequired: assignment.isRequired,
          displayOrder: assignment.displayOrder,
        },
      ];
    });

export const toCategoryDetails = (category: MockCategory) => ({
  id: category.id,
  name: category.name,
  slug: category.slug,
  parentId: category.parentId,
  version: category.version,
  attributes: toCategoryAttributes(category),
});

type CategoryTreeView = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  version: number;
  children: CategoryTreeView[];
};

const byName = <T extends { name: string }>(left: T, right: T) =>
  left.name.localeCompare(right.name);

export const toCategoryTree = (parentId: string | null = null): CategoryTreeView[] =>
  db.categories
    .filter((category) => category.parentId === parentId)
    .sort(byName)
    .map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      parentId: category.parentId,
      version: category.version,
      children: toCategoryTree(category.id),
    }));

export const getDescendantCategoryIds = (categoryId: string): string[] => [
  categoryId,
  ...db.categories
    .filter((category) => category.parentId === categoryId)
    .flatMap((category) => getDescendantCategoryIds(category.id)),
];

export const toVariantView = (productId: string, variant: MockVariant) => ({
  id: variant.id,
  productId,
  sku: variant.sku,
  price: variant.price,
  stockQuantity: variant.stockQuantity,
  options: variant.options,
  updatedAt: variant.updatedAt,
  version: variant.version,
});

export const toImageViews = (images: MockImage[]) =>
  images.map((image, index) => ({
    id: image.id,
    url: image.url,
    contentType: image.contentType,
    sizeBytes: image.sizeBytes,
    sortOrder: index,
    isPrimary: index === 0,
  }));

const categoryName = (categoryId: string) =>
  db.categories.find((category) => category.id === categoryId)?.name ?? "";

const brandName = (brandId: string | null) =>
  brandId ? (db.brands.find((brand) => brand.id === brandId)?.name ?? null) : null;

export const toProductDetails = (product: MockProduct) => ({
  id: product.id,
  name: product.name,
  slug: product.slug,
  description: product.description,
  categoryId: product.categoryId,
  categoryName: categoryName(product.categoryId),
  brandId: product.brandId,
  brandName: brandName(product.brandId),
  status: product.status,
  basePrice: product.basePrice,
  currency: product.currency,
  attributes: product.attributes,
  variants: product.variants.map((variant) => toVariantView(product.id, variant)),
  images: toImageViews(product.images),
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
  version: product.version,
});

export const toProductListItem = (product: MockProduct) => {
  const prices = product.variants.map((variant) => variant.price);
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    categoryId: product.categoryId,
    categoryName: categoryName(product.categoryId),
    brandId: product.brandId,
    brandName: brandName(product.brandId),
    status: product.status,
    basePrice: product.basePrice,
    currency: product.currency,
    minPrice: prices.length > 0 ? Math.min(...prices) : null,
    maxPrice: prices.length > 0 ? Math.max(...prices) : null,
    totalStock: product.variants.reduce((total, variant) => total + variant.stockQuantity, 0),
    variantCount: product.variants.length,
    primaryImageUrl: product.images[0]?.url ?? null,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
};
