import { z } from "zod";

import type { CategoryAttribute } from "@/types/catalog";

export type AttributeFormValue = string | number | boolean | null;

export const TEXT_ATTRIBUTE_MAX_LENGTH = 500;

const isEmpty = (value: AttributeFormValue) =>
  value === null || (typeof value === "string" && value.trim() === "");

type AttributeValueSchema = z.ZodType<AttributeFormValue, AttributeFormValue>;

const baseValueSchema = (attribute: CategoryAttribute): AttributeValueSchema => {
  switch (attribute.dataType) {
    case "Number":
      return z
        .number({ error: `${attribute.name} must be a number` })
        .finite()
        .nullable();
    case "Boolean":
      return z.boolean().nullable();
    case "Enum":
      return z
        .string()
        .nullable()
        .refine(
          (value) => value === null || value === "" || attribute.allowedValues.includes(value),
          {
            message: `Choose one of: ${attribute.allowedValues.join(", ")}`,
          },
        );
    case "Text":
    default:
      return z
        .string()
        .max(
          TEXT_ATTRIBUTE_MAX_LENGTH,
          `${attribute.name} must be at most ${TEXT_ATTRIBUTE_MAX_LENGTH} characters`,
        )
        .nullable();
  }
};

export const buildAttributeValueSchema = (attribute: CategoryAttribute): AttributeValueSchema => {
  const schema = baseValueSchema(attribute);
  if (!attribute.isRequired) {
    return schema;
  }
  return schema.refine((value) => !isEmpty(value), { message: `${attribute.name} is required` });
};

export const splitCategoryAttributes = (attributes: readonly CategoryAttribute[]) => ({
  descriptive: attributes.filter((attribute) => !attribute.isVariantAxis),
  axes: attributes.filter((attribute) => attribute.isVariantAxis),
});

export const buildAttributesSchema = (
  attributes: readonly CategoryAttribute[],
): z.ZodType<Record<string, AttributeFormValue>, Record<string, AttributeFormValue>> =>
  z.object(
    Object.fromEntries(
      attributes
        .filter((attribute) => !attribute.isVariantAxis)
        .map((attribute) => [attribute.code, buildAttributeValueSchema(attribute)]),
    ),
  );

export const buildVariantOptionsSchema = (
  axes: readonly CategoryAttribute[],
): z.ZodType<Record<string, string | null>, Record<string, string | null>> =>
  z.object(
    Object.fromEntries(
      axes.map((axis) => [
        axis.code,
        z
          .string()
          .nullable()
          .refine((value) => !!value, { message: `${axis.name} is required` })
          .refine((value) => !value || axis.allowedValues.includes(value), {
            message: `Choose one of: ${axis.allowedValues.join(", ")}`,
          }),
      ]),
    ),
  );

export const defaultAttributeValue = (attribute: CategoryAttribute): AttributeFormValue =>
  attribute.dataType === "Boolean" ? false : null;

export const normalizeAttributeValue = (
  attribute: CategoryAttribute,
  value: unknown,
): AttributeFormValue => {
  if (value === undefined || value === null) {
    return defaultAttributeValue(attribute);
  }
  switch (attribute.dataType) {
    case "Number":
      return typeof value === "number"
        ? value
        : Number.isFinite(Number(value))
          ? Number(value)
          : null;
    case "Boolean":
      return typeof value === "boolean" ? value : value === "true";
    default:
      return String(value);
  }
};
