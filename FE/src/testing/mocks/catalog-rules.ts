import type { AttributeValue } from "@/types/catalog";

import type { MockCategory } from "./catalog-seed";
import { toCategoryAttributes } from "./catalog-views";
import { db } from "./db";

export const findProduct = (id: string | readonly string[] | undefined) =>
  db.products.find((product) => product.id === id);

export const isSkuTaken = (sku: string, exceptVariantId?: string) =>
  db.products.some((product) =>
    product.variants.some(
      (variant) =>
        variant.sku.toLowerCase() === sku.toLowerCase() && variant.id !== exceptVariantId,
    ),
  );

type CategoryAttributeView = ReturnType<typeof toCategoryAttributes>[number];

type ValidationErrors = Record<string, string[]>;

const addError = (errors: ValidationErrors, key: string, message: string) => {
  errors[key] = [...(errors[key] ?? []), message];
};

const isEmpty = (value: unknown) => value === undefined || value === null || value === "";

const checkValue = (attribute: CategoryAttributeView, value: unknown): string | null => {
  switch (attribute.dataType) {
    case "Number":
      return typeof value === "number" && Number.isFinite(value)
        ? null
        : `${attribute.name} must be a number.`;
    case "Boolean":
      return typeof value === "boolean" ? null : `${attribute.name} must be true or false.`;
    case "Enum":
      return typeof value === "string" && attribute.allowedValues.includes(value)
        ? null
        : `${attribute.name} must be one of: ${attribute.allowedValues.join(", ")}.`;
    default:
      return typeof value === "string" ? null : `${attribute.name} must be text.`;
  }
};

export const validateProductAttributes = (
  category: MockCategory,
  input: Record<string, unknown> | null | undefined,
  errors: ValidationErrors,
): Record<string, AttributeValue> => {
  const attributes = toCategoryAttributes(category).filter((item) => !item.isVariantAxis);
  const values = input ?? {};
  const result: Record<string, AttributeValue> = {};

  Object.keys(values).forEach((code) => {
    if (!attributes.some((attribute) => attribute.code === code)) {
      addError(errors, `attributes.${code}`, `'${code}' is not an attribute of this category.`);
    }
  });

  attributes.forEach((attribute) => {
    const value = values[attribute.code];
    if (isEmpty(value)) {
      if (attribute.isRequired) {
        addError(errors, `attributes.${attribute.code}`, `${attribute.name} is required.`);
      }
      return;
    }
    const message = checkValue(attribute, value);
    if (message) {
      addError(errors, `attributes.${attribute.code}`, message);
      return;
    }
    result[attribute.code] = value as AttributeValue;
  });

  return result;
};

export const validateVariantOptions = (
  category: MockCategory,
  input: Record<string, unknown> | null | undefined,
  errorKey: string,
  errors: ValidationErrors,
): Record<string, string> => {
  const axes = toCategoryAttributes(category).filter((item) => item.isVariantAxis);
  const values = input ?? {};
  const result: Record<string, string> = {};

  Object.keys(values).forEach((code) => {
    if (!axes.some((axis) => axis.code === code)) {
      addError(
        errors,
        `${errorKey}.${code}`,
        `'${code}' is not a variant option of this category.`,
      );
    }
  });

  axes.forEach((axis) => {
    const value = values[axis.code];
    if (isEmpty(value)) {
      addError(errors, `${errorKey}.${axis.code}`, `${axis.name} is required.`);
      return;
    }
    const message = checkValue(axis, value);
    if (message) {
      addError(errors, `${errorKey}.${axis.code}`, message);
      return;
    }
    result[axis.code] = value as string;
  });

  return result;
};

export const optionsSignature = (options: Record<string, string>) =>
  Object.keys(options)
    .sort()
    .map((key) => `${key}=${options[key]}`)
    .join("|");
