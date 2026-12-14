import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/server/auth";
import { claimLiveBounty, ServiceError } from "@/lib/server/bounty-service";
import { getServerEnv } from "@/lib/server/env";
import { handleApiError } from "@/lib/server/http";
import type { Person } from "@/lib/types";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const env = getServerEnv();
    const session = await getCurrentSession();
    if (env.isGitHubOAuthConfigured && !session) {
      throw new ServiceError(
        "Sign in with GitHub to claim a live bounty.",
        401,
        "UNAUTHORIZED"
      );
    }

    const { id } = await context.params;
    const contributor: Person = session
      ? {
          id: session.userId,
          name: session.name,
          handle: session.handle,
          role: "Contributor",
          initials: session.name.slice(0, 2).toUpperCase(),
        }
      : {
          id: "usr-local-contributor",
          name: "Local Contributor",
          handle: "contributor",
          role: "Contributor",
          initials: "LC",
        };

    const bounty = await claimLiveBounty(id, contributor);
    return NextResponse.json({ bounty });
  } catch (err) {
    return handleApiError(err);
  }
}
