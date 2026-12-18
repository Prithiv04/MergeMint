import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import {
  ServiceError,
  settleLiveHoldInvoice,
} from "@/lib/server/bounty-service";
import { handleApiError } from "@/lib/server/http";
import { getPgBountyById, isPgEnabled } from "@/lib/server/pg";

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
          "Only the bounty maintainer may settle.",
          403,
          "FORBIDDEN"
        );
      }
      if (existing.status !== "ready_for_settlement") {
        throw new ServiceError(
          `Cannot settle bounty in status ${existing.status}.`,
          409,
          "SETTLEMENT_NOT_AUTHORIZED"
        );
      }
      throw new ServiceError(
        "Fiber RPC is not reachable from Vercel production.",
        503,
        "FIBER_NOT_CONFIGURED"
      );
    }
    const bounty = await settleLiveHoldInvoice(id, session.userId);
    return NextResponse.json({ bounty });
  } catch (err) {
    return handleApiError(err);
  }
}
