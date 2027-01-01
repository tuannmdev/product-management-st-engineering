import type { z } from "zod";

export class ResponseValidationError extends Error {
  public readonly issues: z.core.$ZodIssue[];

  public constructor(issues: z.core.$ZodIssue[]) {
    super("The server returned data in an unexpected format.");
    this.name = "ResponseValidationError";
    this.issues = issues;
  }
}
