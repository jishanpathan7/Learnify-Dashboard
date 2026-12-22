import { execFileSync } from "node:child_process";

import { getTestDatabaseUrl } from "./test-database";

export default function setup() {
  execFileSync("node_modules/.bin/prisma", ["migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: getTestDatabaseUrl() },
    stdio: ["ignore", "ignore", "inherit"],
  });
}
