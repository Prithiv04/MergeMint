import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/server/auth";
import { getServerEnv } from "@/lib/server/env";

export async function GET() {
  const env = getServerEnv();
  const session = await getCurrentSession();

  return NextResponse.json({
    authenticated: Boolean(session),
    oauthConfigured: env.isGitHubOAuthConfigured,
    user: session
      ? {
          id: session.userId,
          handle: session.handle,
          name: session.name,
          avatarUrl: session.avatarUrl,
        }
      : null,
  });
}
