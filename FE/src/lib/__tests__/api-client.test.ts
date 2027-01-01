import { http, HttpResponse } from "msw";

import { useNotifications } from "@/components/ui/notifications";
import { db } from "@/testing/mocks/db";
import { server } from "@/testing/mocks/server";
import { apiUrl, issueSession, problem } from "@/testing/mocks/utils";

import { api } from "../api-client";
import type { ApiError } from "../api-error";
import { useAuthStore } from "../auth-store";

const EXPIRED_TOKEN = "expired-token";

const assign = vi.fn();

const useProtectedEndpoint = () =>
  server.use(
    http.get(apiUrl("/probe"), ({ request }) =>
      request.headers.get("Authorization")?.startsWith("Bearer mock.")
        ? HttpResponse.json({ ok: true })
        : problem(401, "Unauthorized"),
    ),
  );

const useRefreshResponse = (resolver: () => Response) => {
  const calls = { count: 0 };
  server.use(
    http.post(apiUrl("/auth/refresh"), () => {
      calls.count += 1;
      return resolver();
    }),
  );
  return calls;
};

const requestProbe = () => api.get<{ ok: boolean }>("/probe");

const notificationTitles = () =>
  useNotifications.getState().notifications.map((notification) => notification.title);

describe("api client session refresh", () => {
  beforeEach(() => {
    assign.mockReset();
    vi.stubGlobal("location", {
      ...window.location,
      pathname: "/app/products",
      search: "",
      assign,
    });
    useAuthStore.getState().setAccessToken(EXPIRED_TOKEN);
    useProtectedEndpoint();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("retries the original request with the refreshed token", async () => {
    const calls = useRefreshResponse(() => HttpResponse.json(issueSession(db.users[0])));

    const response = await requestProbe();

    expect(response.data).toEqual({ ok: true });
    expect(calls.count).toBe(1);
    expect(useAuthStore.getState().accessToken).toMatch(/^mock\./);
    expect(assign).not.toHaveBeenCalled();
  });

  it("refreshes only once for concurrent unauthorized requests", async () => {
    const calls = useRefreshResponse(() => HttpResponse.json(issueSession(db.users[0])));

    await Promise.all([requestProbe(), requestProbe(), requestProbe()]);

    expect(calls.count).toBe(1);
  });

  it("keeps the session when refresh fails with a network error", async () => {
    useRefreshResponse(() => HttpResponse.error());

    const error = await requestProbe().catch((reason: ApiError) => reason);

    expect(error).toMatchObject({ isNetworkError: true });
    expect(useAuthStore.getState().accessToken).toBe(EXPIRED_TOKEN);
    expect(assign).not.toHaveBeenCalled();
    expect(notificationTitles()).toEqual(["Network error"]);
  });

  it("keeps the session when refresh is rate limited", async () => {
    useRefreshResponse(() => problem(429, "Too Many Requests"));

    const error = await requestProbe().catch((reason: ApiError) => reason);

    expect(error).toMatchObject({ status: 429 });
    expect(useAuthStore.getState().accessToken).toBe(EXPIRED_TOKEN);
    expect(assign).not.toHaveBeenCalled();
    expect(notificationTitles()).toEqual(["Too many requests"]);
  });

  it("keeps the session when refresh fails with a server error", async () => {
    useRefreshResponse(() => problem(503, "Service Unavailable"));

    const error = await requestProbe().catch((reason: ApiError) => reason);

    expect(error).toMatchObject({ status: 503 });
    expect(useAuthStore.getState().accessToken).toBe(EXPIRED_TOKEN);
    expect(assign).not.toHaveBeenCalled();
  });

  it("signs out and redirects to login when refresh is rejected", async () => {
    useRefreshResponse(() => problem(401, "Refresh token is missing or invalid"));

    const error = await requestProbe().catch((reason: ApiError) => reason);

    expect(error).toMatchObject({ status: 401 });
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(assign).toHaveBeenCalledWith("/auth/login?redirectTo=%2Fapp%2Fproducts");
    expect(notificationTitles()).toEqual([]);
  });
});
