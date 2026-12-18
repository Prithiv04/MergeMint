import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import {
  executeContributorPayout,
  ServiceError,
} from "@/lib/server/bounty-service";
import { handleApiError } from "@/lib/server/http";
import {
  getPgBountyById,
  getPgContributorPayout,
  isPgEnabled,
} from "@/lib/server/pg";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedSession();
    const { id } = await context.params;
    if (isPgEnabled()) {
      const existing = await getPgBountyById(id);
      if (!existing) {
        throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
      }
      if (existing.maintainer.id !== session.userId) {
        throw new ServiceError(
          "Only the bounty maintainer may initiate payout.",
          403,
          "FORBIDDEN"
        );
      }
      const payoutRow = await getPgContributorPayout(id);
      if (!payoutRow) {
        throw new ServiceError(
          "Contributor has not submitted a payout invoice yet.",
          400,
          "PAYOUT_INVOICE_REQUIRED"
        );
      }
      throw new ServiceError(
        "Fiber RPC is not reachable from Vercel production.",
        503,
        "FIBER_NOT_CONFIGURED"
      );
    }
    const payout = await executeContributorPayout(id, session.userId);
    return NextResponse.json({ payout });
  } catch (err) {
    return handleApiError(err);
  }
}
