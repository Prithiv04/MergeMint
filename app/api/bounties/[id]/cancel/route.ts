import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/server/auth";
import {
  cancelLiveBountyInvoice,
  ServiceError,
} from "@/lib/server/bounty-service";
import { getServerEnv } from "@/lib/server/env";
import { handleApiError } from "@/lib/server/http";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const env = getServerEnv();
    const session = await getCurrentSession();
    if (env.isGitHubOAuthConfigured && !session) {
      throw new ServiceError(
        "Sign in with GitHub before requesting cancellation.",
        401,
        "UNAUTHORIZED"
      );
    }
    const { id } = await context.params;
    const bounty = await cancelLiveBountyInvoice(id);
    return NextResponse.json({ bounty });
  } catch (err) {
    return handleApiError(err);
  }
}
