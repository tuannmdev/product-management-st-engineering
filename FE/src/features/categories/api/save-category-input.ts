import { z } from "zod";

import { emptyToNull, optionalSlug, requiredText } from "@/utils/validation";

export const saveCategoryInputSchema = z.object({
  name: requiredText("Name", 100),
  slug: optionalSlug(),
  parentId: z.string().nullable(),
});

export type SaveCategoryInput = z.infer<typeof saveCategoryInputSchema>;

export const toSaveCategoryRequest = (input: SaveCategoryInput) => ({
  name: input.name.trim(),
  slug: emptyToNull(input.slug),
  parentId: input.parentId,
});
