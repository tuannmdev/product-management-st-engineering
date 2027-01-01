import type { AttributeValue, ProductStatus } from "@/types/catalog";

export type ProductRequest = {
  name: string;
  slug: string | null;
  description: string | null;
  categoryId: string;
  brandId: string | null;
  basePrice: number;
  currency: string | null;
  attributes: Record<string, AttributeValue>;
};

export type VariantRequest = {
  sku: string;
  price: number;
  stockQuantity: number;
  options: Record<string, string>;
};

export type CreateProductRequest = ProductRequest & {
  status: ProductStatus;
  variants: VariantRequest[];
};

export type UpdateVariantRequest = Omit<VariantRequest, "stockQuantity">;
