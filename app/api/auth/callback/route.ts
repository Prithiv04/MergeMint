import { NextRequest, NextResponse } from "next/server";
import {
  createSessionCookieValue,
  encryptGitHubTokenCookie,
  getAuthCookieOptions,
  GH_TOKEN_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  shouldUseSecureCookie,
} from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { getServerEnv } from "@/lib/server/env";
import { exchangeOAuthCodeForUser } from "@/lib/server/github";

function resolveSafeRedirect(appUrl: string, nextCookie: string | undefined): string {
  if (nextCookie && nextCookie.startsWith("/app") && !nextCookie.startsWith("//")) {
    const sep = nextCookie.includes("?") ? "&" : "?";
    return `${appUrl}${nextCookie}${sep}github=connected`;
  }
  return `${appUrl}/app?github=connected`;
}

export async function GET(req: NextRequest) {
  const env = getServerEnv();
  const secure = shouldUseSecureCookie(req.nextUrl.protocol, env.appUrl);
  const expiredOpts = getAuthCookieOptions(0, secure);

  const oauthError = req.nextUrl.searchParams.get("error");
  if (oauthError) {
    const errorCode =
      oauthError === "access_denied" ? "access_denied" : "oauth_failed";
    const errRes = NextResponse.redirect(
      `${env.appUrl}/app?auth_error=${errorCode}`
    );
    errRes.cookies.set("mergemint_oauth_state", "", expiredOpts);
    errRes.cookies.set("mergemint_oauth_next", "", expiredOpts);
    return errRes;
  }

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const expectedState = req.cookies.get("mergemint_oauth_state")?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    const errRes = NextResponse.redirect(
      `${env.appUrl}/app?auth_error=invalid_state`
    );
    errRes.cookies.set("mergemint_oauth_state", "", expiredOpts);
    errRes.cookies.set("mergemint_oauth_next", "", expiredOpts);
    return errRes;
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

    const redirectUrl = resolveSafeRedirect(
      env.appUrl,
      req.cookies.get("mergemint_oauth_next")?.value
    );
    const res = NextResponse.redirect(redirectUrl);
    const cookieOpts = getAuthCookieOptions(7 * 24 * 60 * 60, secure);
    res.cookies.set(SESSION_COOKIE_NAME, token, cookieOpts);
    res.cookies.set(
      GH_TOKEN_COOKIE_NAME,
      encryptGitHubTokenCookie(ghUser.accessToken),
      cookieOpts
    );
    res.cookies.set("mergemint_oauth_state", "", expiredOpts);
    res.cookies.set("mergemint_oauth_next", "", expiredOpts);
    return res;
  } catch {
    const errRes = NextResponse.redirect(
      `${env.appUrl}/app?auth_error=oauth_failed`
    );
    errRes.cookies.set("mergemint_oauth_state", "", expiredOpts);
    errRes.cookies.set("mergemint_oauth_next", "", expiredOpts);
    return errRes;
  }
}
