import { http, HttpResponse } from "msw";

import { db, persistDb } from "../db";
import {
  apiUrl,
  issueSession,
  networkDelay,
  problem,
  requireAuth,
  sanitizeUser,
  validationProblem,
} from "../utils";

type LoginBody = {
  email?: string;
  password?: string;
};

export const authHandlers = [
  http.post(apiUrl("/auth/login"), async ({ request }) => {
    await networkDelay();
    const body = (await request.json()) as LoginBody;
    const errors: Record<string, string[]> = {};
    if (!body.email) {
      errors.Email = ["Email is required."];
    }
    if (!body.password) {
      errors.Password = ["Password is required."];
    }
    if (Object.keys(errors).length > 0) {
      return validationProblem(errors);
    }

    const user = db.users.find(
      (item) =>
        item.email.toLowerCase() === body.email?.toLowerCase() && item.password === body.password,
    );
    if (!user) {
      return problem(401, "Invalid credentials", { detail: "Incorrect email or password." });
    }

    db.sessionUserId = user.id;
    persistDb();
    return HttpResponse.json(issueSession(user));
  }),

  http.post(apiUrl("/auth/refresh"), async () => {
    await networkDelay();
    const user = db.users.find((item) => item.id === db.sessionUserId);
    if (!user) {
      return problem(401, "Refresh token is missing or invalid");
    }
    return HttpResponse.json(issueSession(user));
  }),

  http.post(apiUrl("/auth/logout"), async () => {
    await networkDelay();
    db.sessionUserId = null;
    persistDb();
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(apiUrl("/auth/me"), async ({ request }) => {
    await networkDelay();
    const { user, error } = requireAuth(request);
    if (error) {
      return error;
    }
    return HttpResponse.json(sanitizeUser(user));
  }),
];
