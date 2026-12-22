/**
 * The suite writes to its database, so it only ever accepts a local one that
 * is named explicitly. It never falls back to DATABASE_URL.
 */
export const getTestDatabaseUrl = () => {
  const url = process.env.TEST_DATABASE_URL;

  if (!url) {
    throw new Error(
      "Set TEST_DATABASE_URL to a local, disposable PostgreSQL database."
    );
  }

  const { hostname } = new URL(url);

  if (!["localhost", "127.0.0.1"].includes(hostname)) {
    throw new Error(`TEST_DATABASE_URL must be local, but its host is ${hostname}.`);
  }

  return url;
};
