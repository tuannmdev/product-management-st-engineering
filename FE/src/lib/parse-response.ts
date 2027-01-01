import type { z } from "zod";

import { ResponseValidationError } from "./response-validation-error";

export const parseResponse = <TSchema extends z.ZodType>(
  schema: TSchema,
  data: unknown,
): z.infer<TSchema> => {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ResponseValidationError(result.error.issues);
  }
  return result.data;
};
