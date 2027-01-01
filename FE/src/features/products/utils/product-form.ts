import { z } from "zod";

import type {
  AttributeValue,
  CategoryAttribute,
  ProductDetails,
  ProductStatus,
} from "@/types/catalog";
import { productStatusSchema } from "@/types/catalog";
import { emptyToNull, optionalSlug, requiredText } from "@/utils/validation";

import type { CreateProductRequest, ProductRequest, VariantRequest } from "../types";

import {
  buildAttributesSchema,
  buildVariantOptionsSchema,
  defaultAttributeValue,
  normalizeAttributeValue,
  splitCategoryAttributes,
  type AttributeFormValue,
} from "./build-attribute-schema";

export const MAX_PRICE = 1_000_000_000_000;
export const MAX_STOCK = 1_000_000;
export const MAX_VARIANTS = 100;
export const SKU_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export type VariantFormValues = {
  sku: string;
  price: number | null;
  stockQuantity: number | null;
  options: Record<string, string | null>;
};

export type ProductFormValues = {
  name: string;
  slug: string;
  description: string;
  categoryId: string | null;
  brandId: string | null;
  basePrice: number | null;
  currency: string;
  status: ProductStatus;
  attributes: Record<string, AttributeFormValue>;
  variants: VariantFormValues[];
};

export const PRODUCT_FORM_FIELDS = [
  "name",
  "slug",
  "description",
  "categoryId",
  "brandId",
  "basePrice",
  "currency",
  "status",
  "attributes",
  "variants",
] as const;

export const requiredNumber = (label: string, { min = 0, max = MAX_PRICE, integer = false } = {}) =>
  z
    .number({ error: `${label} must be a number` })
    .nullable()
    .superRefine((value, context) => {
      const fail = (message: string) => context.addIssue({ code: "custom", message });
      if (value === null) {
        fail(`${label} is required`);
      } else if (value < min) {
        fail(`${label} must be at least ${min}`);
      } else if (value > max) {
        fail(`${label} must be at most ${max.toLocaleString("en-US")}`);
      } else if (integer && !Number.isInteger(value)) {
        fail(`${label} must be a whole number`);
      }
    });

export const skuSchema = z
  .string()
  .trim()
  .min(1, "SKU is required")
  .max(64, "SKU must be at most 64 characters")
  .regex(SKU_PATTERN, "Use letters, digits, '.', '_' or '-' (start with a letter or digit)");

export const buildVariantSchema = (axes: readonly CategoryAttribute[]) =>
  z.object({
    sku: skuSchema,
    price: requiredNumber("Price"),
    stockQuantity: requiredNumber("Stock", { max: MAX_STOCK, integer: true }),
    options: buildVariantOptionsSchema(axes),
  });

export const optionsSignature = (
  options: Record<string, string | null>,
  axes: readonly CategoryAttribute[],
) => axes.map((axis) => `${axis.code}=${(options[axis.code] ?? "").toLowerCase()}`).join("|");

export const buildProductFormSchema = (
  attributes: readonly CategoryAttribute[],
  mode: "create" | "edit",
): z.ZodType<ProductFormValues, ProductFormValues> => {
  const { axes } = splitCategoryAttributes(attributes);

  return z
    .object({
      name: requiredText("Name", 200),
      slug: optionalSlug(220),
      description: z.string().max(4000, "Description must be at most 4000 characters"),
      categoryId: z
        .string()
        .nullable()
        .refine((value) => !!value, { message: "Category is required" }),
      brandId: z.string().nullable(),
      basePrice: requiredNumber("Base price"),
      currency: z
        .string()
        .trim()
        .regex(/^[A-Za-z]{3}$/, "Use a 3-letter ISO currency code, e.g. VND"),
      status: productStatusSchema,
      attributes: buildAttributesSchema(attributes),
      variants: z
        .array(buildVariantSchema(axes))
        .max(MAX_VARIANTS, `At most ${MAX_VARIANTS} variants can be created at once`),
    })
    .superRefine((values, context) => {
      if (mode === "create" && values.status === "Active" && values.variants.length === 0) {
        context.addIssue({
          code: "custom",
          path: ["status"],
          message: "Add at least one variant before activating the product",
        });
      }

      if (axes.length === 0 && values.variants.length > 1) {
        context.addIssue({
          code: "custom",
          path: ["variants"],
          message: "This category has no variant axes, so only one variant is allowed",
        });
      }

      const skus = new Map<string, number>();
      const signatures = new Map<string, number>();
      values.variants.forEach((variant, index) => {
        const sku = variant.sku.trim().toUpperCase();
        if (sku) {
          if (skus.has(sku)) {
            context.addIssue({
              code: "custom",
              path: ["variants", index, "sku"],
              message: "Duplicate SKU",
            });
          } else {
            skus.set(sku, index);
          }
        }
        if (axes.length > 0 && axes.every((axis) => variant.options[axis.code])) {
          const signature = optionsSignature(variant.options, axes);
          if (signatures.has(signature)) {
            context.addIssue({
              code: "custom",
              path: ["variants", index, "options", axes[0].code],
              message: "Another variant already uses this combination",
            });
          } else {
            signatures.set(signature, index);
          }
        }
      });
    });
};

export const buildAttributeDefaults = (
  attributes: readonly CategoryAttribute[],
  existing: Record<string, unknown> = {},
): Record<string, AttributeFormValue> =>
  Object.fromEntries(
    splitCategoryAttributes(attributes).descriptive.map((attribute) => [
      attribute.code,
      attribute.code in existing
        ? normalizeAttributeValue(attribute, existing[attribute.code])
        : defaultAttributeValue(attribute),
    ]),
  );

export const createEmptyVariant = (
  axes: readonly CategoryAttribute[],
  price: number | null,
): VariantFormValues => ({
  sku: "",
  price,
  stockQuantity: 0,
  options: Object.fromEntries(axes.map((axis) => [axis.code, null])),
});

export const emptyProductFormValues: ProductFormValues = {
  name: "",
  slug: "",
  description: "",
  categoryId: null,
  brandId: null,
  basePrice: null,
  currency: "VND",
  status: "Draft",
  attributes: {},
  variants: [],
};

export const productToFormValues = (
  product: ProductDetails,
  categoryAttributes: readonly CategoryAttribute[],
): ProductFormValues => ({
  name: product.name,
  slug: product.slug,
  description: product.description ?? "",
  categoryId: product.categoryId,
  brandId: product.brandId ?? null,
  basePrice: product.basePrice,
  currency: product.currency,
  status: product.status,
  attributes: buildAttributeDefaults(categoryAttributes, product.attributes),
  variants: [],
});

const toAttributesPayload = (
  values: Record<string, AttributeFormValue>,
  attributes: readonly CategoryAttribute[],
): Record<string, AttributeValue> => {
  const payload: Record<string, AttributeValue> = {};
  splitCategoryAttributes(attributes).descriptive.forEach((attribute) => {
    const value = values[attribute.code];
    if (value === null || value === undefined) {
      return;
    }
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed !== "") {
        payload[attribute.code] = trimmed;
      }
      return;
    }
    payload[attribute.code] = value;
  });
  return payload;
};

export const toVariantOptionsPayload = (
  options: Record<string, string | null>,
  axes: readonly CategoryAttribute[],
): Record<string, string> =>
  Object.fromEntries(
    axes.flatMap((axis) => {
      const value = options[axis.code];
      return value ? [[axis.code, value]] : [];
    }),
  );

export const toVariantRequest = (
  variant: VariantFormValues,
  axes: readonly CategoryAttribute[],
): VariantRequest => ({
  sku: variant.sku.trim().toUpperCase(),
  price: variant.price ?? 0,
  stockQuantity: variant.stockQuantity ?? 0,
  options: toVariantOptionsPayload(variant.options, axes),
});

export const toProductRequest = (
  values: ProductFormValues,
  attributes: readonly CategoryAttribute[],
): ProductRequest => ({
  name: values.name.trim(),
  slug: emptyToNull(values.slug),
  description: emptyToNull(values.description),
  categoryId: values.categoryId ?? "",
  brandId: values.brandId,
  basePrice: values.basePrice ?? 0,
  currency: values.currency.trim().toUpperCase(),
  attributes: toAttributesPayload(values.attributes, attributes),
});

export const toCreateProductRequest = (
  values: ProductFormValues,
  attributes: readonly CategoryAttribute[],
): CreateProductRequest => {
  const { axes } = splitCategoryAttributes(attributes);
  return {
    ...toProductRequest(values, attributes),
    status: values.status,
    variants: values.variants.map((variant) => toVariantRequest(variant, axes)),
  };
};

export const hasAttributeInput = (values: ProductFormValues) =>
  Object.values(values.attributes).some(
    (value) => value !== null && value !== false && value !== "",
  ) || values.variants.some((variant) => Object.values(variant.options).some((value) => !!value));
