import { z } from "zod";

import { emptyToNull, optionalSlug, requiredText } from "@/utils/validation";

export const saveBrandInputSchema = z.object({
  name: requiredText("Name", 100),
  slug: optionalSlug(),
});

export type SaveBrandInput = z.infer<typeof saveBrandInputSchema>;

export const toSaveBrandRequest = (input: SaveBrandInput) => ({
  name: input.name.trim(),
  slug: emptyToNull(input.slug),
});
