import crypto from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createUser, ensureSchema, getUserByEmail, getUserByGoogleId } from "../../../lib/db";
import { createSession, clearCookie, setCookie } from "../../../lib/auth";
import { env } from "../../../lib/env";
import { getOrigin } from "../../../lib/http";
import { parseCookies } from "../../../lib/auth";

export const config = { runtime: "nodejs" };

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const origin = getOrigin(req);
  const redirectUri = `${origin}/api/auth/google/callback`;

  const state = typeof req.query.state === "string" ? req.query.state : null;
  const code = typeof req.query.code === "string" ? req.query.code : null;
  const error = typeof req.query.error === "string" ? req.query.error : null;

  const cookies = parseCookies(req.headers.cookie);
  const expectedState = cookies[env.OAUTH_STATE_COOKIE];

  if (error) {
    res.redirect(`${origin}/?auth_error=${encodeURIComponent(error)}`);
    return;
  }
  if (!state || !expectedState || state !== expectedState) {
    res.redirect(`${origin}/?auth_error=invalid_state`);
    return;
  }
  if (!code) {
    res.redirect(`${origin}/?auth_error=missing_code`);
    return;
  }

  clearCookie(res, env.OAUTH_STATE_COOKIE);

  try {
    const tokenBody = new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    });
    const tokenRes = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: tokenBody.toString(),
    });
    const tokenData = (await tokenRes.json()) as { access_token?: string; error?: string };
    if (!tokenData.access_token) {
      res.redirect(`${origin}/?auth_error=token_exchange_failed`);
      return;
    }

    const infoRes = await fetch(USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const info = (await infoRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };

    if (!info.sub || !info.email) {
      res.redirect(`${origin}/?auth_error=userinfo_failed`);
      return;
    }

    await ensureSchema();
    let user = await getUserByGoogleId(info.sub);
    if (!user) {
      const byEmail = await getUserByEmail(info.email);
      if (byEmail && !byEmail.password_hash) {
        user = byEmail;
        await updateGoogleLink(user.id, info.sub);
      } else if (byEmail) {
        res.redirect(`${origin}/?auth_error=email_taken`);
        return;
      } else {
        user = await createUser({
          id: crypto.randomUUID(),
          email: info.email,
          name: info.name || "Google Reader",
          avatar: info.picture,
          googleId: info.sub,
        });
      }
    }

    const sessionToken = await createSession(user.id);
    setCookie(res, env.COOKIE_NAME, sessionToken, env.SESSION_MAX_AGE_SECONDS);
    res.redirect(`${origin}/`);
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    res.redirect(`${origin}/?auth_error=oauth_failed`);
  }
}

async function updateGoogleLink(userId: string, googleId: string): Promise<void> {
  const { db } = await import("../../../lib/db");
  await db.execute({
    sql: "UPDATE users SET google_id = ? WHERE id = ?",
    args: [googleId, userId],
  });
}
