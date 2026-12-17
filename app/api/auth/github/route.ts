import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getAuthCookieOptions,
  shouldUseSecureCookie,
} from "@/lib/server/auth";
import { getServerEnv } from "@/lib/server/env";
import { buildGitHubOAuthUrl } from "@/lib/server/github";

function resolveSafeNextPath(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/app") || raw.startsWith("//")) return null;
  return raw;
}

export async function GET(req: NextRequest) {
  const env = getServerEnv();
  if (!env.isGitHubOAuthConfigured || !env.sessionSecret) {
    const accept = req.headers.get("accept") || "";
    if (accept.includes("text/html")) {
      return NextResponse.redirect(
        `${env.appUrl}/app?auth_error=oauth_not_configured`
      );
    }
    return NextResponse.json(
      {
        error:
          "GitHub OAuth is not configured (requires GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, and SESSION_SECRET).",
        code: "OAUTH_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const secure = shouldUseSecureCookie(req.nextUrl.protocol, env.appUrl);
  const state = crypto.randomBytes(16).toString("hex");
  const url = buildGitHubOAuthUrl(state);
  const res = NextResponse.redirect(url);
  res.cookies.set("mergemint_oauth_state", state, getAuthCookieOptions(600, secure));

  const nextPath = resolveSafeNextPath(req.nextUrl.searchParams.get("next"));
  if (nextPath) {
    res.cookies.set(
      "mergemint_oauth_next",
      nextPath,
      getAuthCookieOptions(600, secure)
    );
  } else {
    res.cookies.set("mergemint_oauth_next", "", getAuthCookieOptions(0, secure));
  }

  return res;
}
