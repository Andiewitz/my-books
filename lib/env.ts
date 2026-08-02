import "dotenv/config";

const IS_PROD = process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";

const DATABASE_URL = process.env.TURSO_DATABASE_URL || (IS_PROD ? "" : "file:storytold.db");

if (!DATABASE_URL) {
  throw new Error(
    "TURSO_DATABASE_URL is required in production. Create a Turso database and set the env var in Vercel."
  );
}

export const env = {
  TURSO_DATABASE_URL: DATABASE_URL,
  TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN || "",
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "",
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || "",
  COOKIE_NAME: process.env.COOKIE_NAME || "storytold_session",
  OAUTH_STATE_COOKIE: process.env.OAUTH_STATE_COOKIE || "storytold_oauth_state",
  SESSION_MAX_AGE_SECONDS: Number(process.env.SESSION_MAX_AGE_SECONDS || 60 * 60 * 24 * 30),
  IS_PROD,
};
