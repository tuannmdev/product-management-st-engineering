import { delay, HttpResponse, type JsonBodyType } from "msw";

import { env } from "@/config/env";
import type { ProblemDetails } from "@/types/api";

import { db, type MockUser } from "./db";

export const apiUrl = (path: string) => `${env.API_URL}${path}`;

export const networkDelay = () => delay(import.meta.env.MODE === "test" ? 0 : 250);

export const problem = (status: number, title: string, extra: Partial<ProblemDetails> = {}) =>
  HttpResponse.json(
    { type: `https://httpstatuses.io/${status}`, title, status, ...extra },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );

export const validationProblem = (errors: Record<string, string[]>) =>
  problem(400, "One or more validation errors occurred.", { errors });

export const notFound = (resource: string) =>
  problem(404, "Resource not found", { detail: `${resource} was not found.`, code: "not_found" });

export const conflict = (code: string, detail: string, field?: string) =>
  problem(409, "Conflict", {
    detail,
    code,
    ...(field ? { errors: { [field]: [detail] } } : {}),
  });

export const businessRule = (code: string, detail: string) =>
  problem(409, "Business rule violation", { detail, code });

export const checkIfMatch = (request: Request, version: number): Response | null => {
  const header = request.headers.get("If-Match");
  if (!header) {
    return problem(428, "Precondition required", {
      detail:
        "The If-Match header is required for this operation. Send the ETag returned by the latest GET.",
      code: "precondition_required",
    });
  }
  if (header.replace(/^W\//, "").replace(/"/g, "") !== String(version)) {
    return problem(412, "Precondition failed", {
      detail: "The resource was modified by another request. Reload it and try again.",
      code: "precondition_failed",
    });
  }
  return null;
};

export const withEtag = (body: JsonBodyType, version: number, status = 200) =>
  HttpResponse.json(body, { status, headers: { ETag: `"${version}"` } });

export const slugify = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const newId = () => crypto.randomUUID();

export const nowIso = () => new Date().toISOString();

export const sanitizeUser = ({ password: _password, ...user }: MockUser) => user;

export const issueSession = (user: MockUser) => ({
  accessToken: `mock.${user.id}.${Date.now()}`,
  tokenType: "Bearer",
  expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  user: sanitizeUser(user),
});

type AuthResult = { user: MockUser; error?: undefined } | { user?: undefined; error: Response };

export const requireAuth = (request: Request): AuthResult => {
  const header = request.headers.get("Authorization") ?? "";
  const [, token] = header.split(" ");
  const userId = token?.startsWith("mock.") ? token.split(".")[1] : undefined;
  const user = db.users.find((item) => item.id === userId);
  if (!user) {
    return { error: problem(401, "Unauthorized") };
  }
  return { user };
};

export const requireAdmin = (request: Request): AuthResult => {
  const result = requireAuth(request);
  if (result.error) {
    return result;
  }
  if (result.user.role !== "Admin") {
    return { error: problem(403, "Forbidden") };
  }
  return result;
};
