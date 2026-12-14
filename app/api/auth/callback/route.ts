import { NextRequest, NextResponse } from "next/server";
import {
  createSessionCookieValue,
  encryptGitHubTokenCookie,
  GH_TOKEN_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { getServerEnv } from "@/lib/server/env";
import { exchangeOAuthCodeForUser } from "@/lib/server/github";

export async function GET(req: NextRequest) {
  const env = getServerEnv();
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const expectedState = req.cookies.get("mergemint_oauth_state")?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${env.appUrl}/app?auth_error=invalid_state`);
  }

  try {
    const ghUser = await exchangeOAuthCodeForUser(code);
    const db = getDb();
    const userId = `usr-gh-${ghUser.githubId}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO users (id, github_id, handle, name, avatar_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(github_id) DO UPDATE SET handle = excluded.handle, name = excluded.name, avatar_url = excluded.avatar_url`
    ).run(
      userId,
      ghUser.githubId,
      ghUser.handle,
      ghUser.name,
      ghUser.avatarUrl,
      now
    );

    const token = createSessionCookieValue({
      userId,
      handle: ghUser.handle,
      name: ghUser.name,
      avatarUrl: ghUser.avatarUrl,
    });

    const res = NextResponse.redirect(`${env.appUrl}/app`);
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
      secure: process.env.NODE_ENV === "production",
    });
    res.cookies.set(
      GH_TOKEN_COOKIE_NAME,
      encryptGitHubTokenCookie(ghUser.accessToken),
      {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
        secure: process.env.NODE_ENV === "production",
      }
    );
    res.cookies.delete("mergemint_oauth_state");
    return res;
  } catch {
    return NextResponse.redirect(`${env.appUrl}/app?auth_error=oauth_failed`);
  }
}
