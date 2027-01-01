import { z } from "zod";

import { GetApiV1AuthMeResponse, PostApiV1AuthLoginResponse } from "./generated/models";

export const problemDetailsSchema = z
  .object({
    type: z.string().optional(),
    title: z.string().optional(),
    status: z.number().optional(),
    detail: z.string().nullish(),
    instance: z.string().nullish(),
    traceId: z.string().optional(),
    code: z.string().optional(),
    errors: z.record(z.string(), z.array(z.string())).optional(),
  })
  .loose();

export type ProblemDetails = z.infer<typeof problemDetailsSchema>;

export type Paged<TItem> = {
  items: TItem[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export const userSchema = GetApiV1AuthMeResponse;

export const roleSchema = userSchema.shape.role;

export type Role = z.infer<typeof roleSchema>;

export type User = z.infer<typeof userSchema>;

export const authResponseSchema = PostApiV1AuthLoginResponse;

export type AuthResponse = z.infer<typeof authResponseSchema>;
