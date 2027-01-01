import { defineConfig } from "orval";

export default defineConfig({
  models: {
    input: {
      target: process.env.OPENAPI_URL ?? "http://localhost:8080/openapi/v1.json",
    },
    output: {
      mode: "single",
      target: "src/types/generated/models.ts",
      client: "zod",
      fileExtension: ".zod.ts",
      clean: true,
    },
    hooks: {
      afterAllFilesWrite: "prettier --write",
    },
  },
});
