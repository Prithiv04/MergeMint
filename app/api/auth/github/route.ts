import crypto from "crypto";
import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/server/env";
import { buildGitHubOAuthUrl } from "@/lib/server/github";

export async function GET() {
  const env = getServerEnv();
  if (!env.isGitHubOAuthConfigured || !env.sessionSecret) {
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
