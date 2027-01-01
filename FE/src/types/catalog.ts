import { z } from "zod";

import {
  GetApiV1AttributeDefinitionsResponseItem,
  GetApiV1BrandsResponseItem,
  GetApiV1CategoriesIdAttributesResponseItem,
  GetApiV1CategoriesResponseItem,
  GetApiV1ProductsResponse,
  GetCategoryResponse,
  GetProductResponse,
} from "./generated/models";

export const productStatusSchema = GetProductResponse.shape.status;

export type ProductStatus = z.infer<typeof productStatusSchema>;

export const PRODUCT_STATUSES = productStatusSchema.options;

export const attributeDataTypeSchema = GetApiV1AttributeDefinitionsResponseItem.shape.dataType;

export type AttributeDataType = z.infer<typeof attributeDataTypeSchema>;

export const ATTRIBUTE_DATA_TYPES = attributeDataTypeSchema.options;

export const attributeValueSchema = z.union([z.string(), z.number(), z.boolean()]);

export type AttributeValue = z.infer<typeof attributeValueSchema>;

export const brandSchema = GetApiV1BrandsResponseItem;

export type Brand = z.infer<typeof brandSchema>;

export const attributeDefinitionSchema = GetApiV1AttributeDefinitionsResponseItem;

export type AttributeDefinition = z.infer<typeof attributeDefinitionSchema>;

export const categoryAttributeSchema = GetApiV1CategoriesIdAttributesResponseItem;

export type CategoryAttribute = z.infer<typeof categoryAttributeSchema>;

export const categorySchema = GetCategoryResponse;

export type Category = z.infer<typeof categorySchema>;

export type CategoryTreeNode = Omit<z.infer<typeof GetApiV1CategoriesResponseItem>, "children"> & {
  children: CategoryTreeNode[];
};

export const categoryTreeNodeSchema: z.ZodType<CategoryTreeNode> =
  GetApiV1CategoriesResponseItem.extend({
    get children() {
      return z.array(categoryTreeNodeSchema);
    },
  });

export const productPageSchema = GetApiV1ProductsResponse;

export const productListItemSchema = GetApiV1ProductsResponse.shape.items.element;

export type ProductListItem = z.infer<typeof productListItemSchema>;

export const productVariantSchema = GetProductResponse.shape.variants.element.extend({
  options: z.record(z.string(), z.string()),
});

export type ProductVariant = z.infer<typeof productVariantSchema>;

export const productImageSchema = GetProductResponse.shape.images.element;

export type ProductImage = z.infer<typeof productImageSchema>;

export const productDetailsSchema = GetProductResponse.extend({
  attributes: z.record(z.string(), attributeValueSchema.nullable()),
  variants: z.array(productVariantSchema),
});

export type ProductDetails = z.infer<typeof productDetailsSchema>;
