import { NextResponse } from "next/server";
import {
  getCurrentSession,
  getGitHubAccessTokenFromCookie,
} from "@/lib/server/auth";
import { getServerEnv } from "@/lib/server/env";

export async function GET() {
  const env = getServerEnv();
  const session = await getCurrentSession();
  const ghToken = session ? await getGitHubAccessTokenFromCookie() : null;

  return NextResponse.json(
    {
      authenticated: Boolean(session),
      githubConnected: Boolean(session && ghToken),
      oauthConfigured: env.isGitHubOAuthConfigured,
      user: session
        ? {
            id: session.userId,
            handle: session.handle,
            name: session.name,
            avatarUrl: session.avatarUrl,
          }
        : null,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
