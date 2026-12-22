import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname) },
  },
  esbuild: { jsx: "automatic" },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    globalSetup: ["tests/global-setup.ts"],
    setupFiles: ["tests/setup.ts"],
    env: {
      // Dummy values. Nothing in the suite calls these services.
      NEXT_PUBLIC_CREATOR_ID_1: "creator_1",
      MUX_TOKEN_ID: "mux_id",
      MUX_TOKEN_SECRET: "mux_secret",
      STRIPE_API_KEY: "sk_test_dummy",
      STRIPE_WEBHOOK_SECRET: "whsec_dummy",
    },
  },
});
