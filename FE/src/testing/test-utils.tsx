import { QueryClient } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";

import { AppProvider } from "@/app/provider";
import { createAppRoutes } from "@/app/router";
import { queryConfig } from "@/lib/react-query";

import { db, persistDb } from "./mocks/db";

export type TestUserKind = "admin" | "viewer";

export const signInAs = (kind: TestUserKind) => {
  const user = db.users.find((item) => item.role === (kind === "admin" ? "Admin" : "Viewer"));
  if (!user) {
    throw new Error(`No seeded ${kind} user`);
  }
  db.sessionUserId = user.id;
  persistDb();
  return user;
};

export const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      ...queryConfig,
      queries: { ...queryConfig.queries, retry: false, gcTime: Infinity },
    },
  });

const loadingIndicators = () =>
  screen.queryAllByRole("status").filter((element) => !element.hasAttribute("aria-live"));

export const waitForLoadingToFinish = () =>
  waitFor(() => expect(loadingIndicators()).toHaveLength(0), { timeout: 10000 });

type RenderAppOptions = {
  user?: TestUserKind | null;
};

export const renderApp = async (url = "/app", { user = "admin" }: RenderAppOptions = {}) => {
  if (user) {
    signInAs(user);
  }
  const queryClient = createTestQueryClient();
  const router = createMemoryRouter(createAppRoutes(queryClient), { initialEntries: [url] });
  const result = render(
    <AppProvider queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProvider>,
  );
  await waitFor(
    () => {
      expect(router.state.initialized).toBe(true);
      expect(router.state.navigation.state).toBe("idle");
    },
    { timeout: 15000 },
  );
  await waitForLoadingToFinish();
  return { ...result, router, queryClient, user: userEvent.setup() };
};

export * from "@testing-library/react";
