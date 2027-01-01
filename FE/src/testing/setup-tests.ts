import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";

import { useNotifications } from "@/components/ui/notifications";
import { useAuthStore } from "@/lib/auth-store";

import { resetDb } from "./mocks/db";
import { server } from "./mocks/server";

beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetDb();
  useAuthStore.getState().clear();
  useNotifications.setState({ notifications: [] });
});

afterAll(() => {
  server.close();
});
