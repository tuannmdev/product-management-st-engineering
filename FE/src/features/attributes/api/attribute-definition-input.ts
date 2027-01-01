import { z } from "zod";

import { attributeDataTypeSchema } from "@/types/catalog";
import { requiredText } from "@/utils/validation";

export const ATTRIBUTE_CODE_PATTERN = /^[a-z][a-z0-9_]{1,49}$/;

export const attributeDefinitionInputSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1, "Code is required")
      .max(50, "Code must be at most 50 characters")
      .regex(
        ATTRIBUTE_CODE_PATTERN,
        "2-50 chars: start with a letter, then lowercase letters, digits or _",
      ),
    name: requiredText("Name", 100),
    dataType: attributeDataTypeSchema,
    allowedValues: z.array(z.string().trim().min(1).max(100)),
    isVariantAxis: z.boolean(),
  })
  .superRefine((value, context) => {
    if (value.dataType === "Enum" && value.allowedValues.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["allowedValues"],
        message: "An enum attribute needs at least one allowed value",
      });
    }
    const normalized = value.allowedValues.map((item) => item.toLowerCase());
    if (new Set(normalized).size !== normalized.length) {
      context.addIssue({
        code: "custom",
        path: ["allowedValues"],
        message: "Allowed values must be unique",
      });
    }
    if (value.isVariantAxis && value.dataType !== "Enum") {
      context.addIssue({
        code: "custom",
        path: ["isVariantAxis"],
        message: "Only enum attributes can be a variant axis",
      });
    }
  });

export type AttributeDefinitionInput = z.infer<typeof attributeDefinitionInputSchema>;

export const toAllowedValues = (input: AttributeDefinitionInput) =>
  input.dataType === "Enum" ? input.allowedValues.map((item) => item.trim()) : null;
