import { z } from "zod";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

export const optionalSlug = (max = 120) =>
  z
    .string()
    .trim()
    .max(max, `Slug must be at most ${max} characters`)
    .refine((value) => value === "" || SLUG_PATTERN.test(value), {
      message: "Use lowercase letters, numbers and single hyphens",
    });

export const emptyToNull = (value: string | null | undefined) => {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
};
