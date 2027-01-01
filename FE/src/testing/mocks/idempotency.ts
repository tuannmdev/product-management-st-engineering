import { HttpResponse } from "msw";

import { db, persistDb } from "./db";
import { problem } from "./utils";

type IdempotentHandler = () => Promise<Response> | Response;

export const withIdempotency = async (
  request: Request,
  scope: string,
  body: unknown,
  handler: IdempotentHandler,
): Promise<Response> => {
  const key = request.headers.get("Idempotency-Key");
  if (!key) {
    return handler();
  }

  const storageKey = `${scope}:${key}`;
  const fingerprint = JSON.stringify(body);
  const existing = db.idempotency[storageKey];
  if (existing) {
    if (existing.fingerprint !== fingerprint) {
      return problem(422, "Idempotency key reused", {
        detail: "The idempotency key was already used with a different request body.",
        code: "idempotency_key_reused",
      });
    }
    return HttpResponse.json(existing.body as object, {
      status: existing.status,
      headers: { "Idempotent-Replayed": "true" },
    });
  }

  const response = await handler();
  if (response.ok) {
    db.idempotency[storageKey] = {
      fingerprint,
      status: response.status,
      body: await response.clone().json(),
    };
    persistDb();
  }
  return response;
};
