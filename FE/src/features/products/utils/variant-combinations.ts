import type { CategoryAttribute } from "@/types/catalog";

import { MAX_VARIANTS, optionsSignature, type VariantFormValues } from "./product-form";

const cartesian = (axes: readonly CategoryAttribute[]): Record<string, string>[] =>
  axes.reduce<Record<string, string>[]>(
    (combinations, axis) =>
      combinations.flatMap((combination) =>
        axis.allowedValues.map((value) => ({ ...combination, [axis.code]: value })),
      ),
    [{}],
  );

const toSkuPart = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toUpperCase();

export const suggestSku = (productName: string, options: Record<string, string | null>) => {
  const base = toSkuPart(productName).slice(0, 24).replace(/-+$/, "") || "SKU";
  const parts = Object.values(options)
    .filter((value): value is string => !!value)
    .map(toSkuPart);
  return [base, ...parts].join("-").slice(0, 64);
};

export const generateMissingVariants = (
  axes: readonly CategoryAttribute[],
  existing: readonly VariantFormValues[],
  productName: string,
  price: number | null,
): VariantFormValues[] => {
  if (axes.length === 0) {
    return [];
  }
  const taken = new Set(existing.map((variant) => optionsSignature(variant.options, axes)));
  const room = Math.max(0, MAX_VARIANTS - existing.length);

  return cartesian(axes)
    .filter((options) => !taken.has(optionsSignature(options, axes)))
    .slice(0, room)
    .map((options) => ({
      sku: suggestSku(productName, options),
      price,
      stockQuantity: 0,
      options,
    }));
};
