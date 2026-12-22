import { vi } from "vitest";

import { getTestDatabaseUrl } from "./test-database";

process.env.DATABASE_URL = getTestDatabaseUrl();

// Clerk is the outer edge: tests choose who is signed in.
vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: globalThis.testUserId ?? null }),
}));
