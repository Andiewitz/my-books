import crypto from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { env } from "../../lib/env";
import { getOrigin, methodGuard } from "../../lib/http";
import { setCookie } from "../../lib/auth";

export const config = { runtime: "nodejs" };

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!methodGuard(req, res, "GET")) return;

  if (!env.GOOGLE_CLIENT_ID) {
    res.status(500).json({ error: "Google sign-in is not configured." });
    return;
  }

  const state = crypto.randomBytes(16).toString("hex");
  setCookie(res, env.OAUTH_STATE_COOKIE, state, 600);

  const origin = getOrigin(req);
  const redirectUri = `${origin}/api/auth/google/callback`;

  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    state,
  });

  res.redirect(`${GOOGLE_AUTH_URL}?${params.toString()}`);
}
