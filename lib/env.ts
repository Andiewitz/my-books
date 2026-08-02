import "dotenv/config";

export const env = {
  TURSO_DATABASE_URL: process.env.TURSO_DATABASE_URL || "file:storytold.db",
  TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN || "",
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "",
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || "",
  COOKIE_NAME: process.env.COOKIE_NAME || "storytold_session",
  OAUTH_STATE_COOKIE: process.env.OAUTH_STATE_COOKIE || "storytold_oauth_state",
  SESSION_MAX_AGE_SECONDS: Number(process.env.SESSION_MAX_AGE_SECONDS || 60 * 60 * 24 * 30),
  IS_PROD: process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production",
};
