import { z } from "zod";

const envSchema = z.object({
  API_URL: z.url().default("http://localhost:8080/api/v1"),
  ENABLE_API_MOCKING: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

const createEnv = () => {
  const parsed = envSchema.safeParse({
    API_URL: import.meta.env.VITE_API_URL || undefined,
    ENABLE_API_MOCKING: import.meta.env.VITE_ENABLE_API_MOCKING || undefined,
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid environment variables:\n${Object.entries(z.flattenError(parsed.error).fieldErrors)
        .map(([key, messages]) => `- VITE_${key}: ${(messages ?? []).join(", ")}`)
        .join("\n")}`,
    );
  }

  return parsed.data;
};

export const env = createEnv();
