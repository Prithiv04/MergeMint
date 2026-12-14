import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/server/env";
import { buildGitHubOAuthUrl } from "@/lib/server/github";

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

  const state = crypto.randomBytes(16).toString("hex");
  const url = buildGitHubOAuthUrl(state);
  const res = NextResponse.redirect(url);
  res.cookies.set("mergemint_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
