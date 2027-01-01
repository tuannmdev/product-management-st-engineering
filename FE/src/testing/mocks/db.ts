import type { Role, User } from "@/types/api";

import { seedCatalog, type MockCatalog } from "./catalog-seed";

export type MockUser = User & {
  password: string;
};

export type MockIdempotencyRecord = {
  fingerprint: string;
  status: number;
  body: unknown;
};

export type MockDb = MockCatalog & {
  users: MockUser[];
  sessionUserId: string | null;
  idempotency: Record<string, MockIdempotencyRecord>;
};

const STORAGE_KEY = "product-catalog-mock-db";

const canPersist = () =>
  import.meta.env.MODE !== "test" &&
  typeof window !== "undefined" &&
  typeof window.localStorage !== "undefined";

const createUser = (
  id: string,
  email: string,
  displayName: string,
  password: string,
  role: Role,
): MockUser => ({
  id,
  email,
  displayName,
  password,
  role,
});

export const seedDb = (): MockDb => ({
  users: [
    createUser(
      "8d0f7a8e-3c51-4b43-9f55-0f3c9a0b1a01",
      "admin@productcatalog.local",
      "Catalog Admin",
      "Admin@123456",
      "Admin",
    ),
    createUser(
      "8d0f7a8e-3c51-4b43-9f55-0f3c9a0b1a02",
      "viewer@productcatalog.local",
      "Catalog Viewer",
      "Viewer@123456",
      "Viewer",
    ),
  ],
  sessionUserId: null,
  idempotency: {},
  ...seedCatalog(),
});

const loadDb = (): MockDb => {
  if (canPersist()) {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        return { ...seedDb(), ...(JSON.parse(stored) as Partial<MockDb>) };
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
  }
  return seedDb();
};

export const db: MockDb = loadDb();

export const persistDb = () => {
  if (canPersist()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }
};

export const resetDb = () => {
  Object.assign(db, seedDb());
  persistDb();
};
