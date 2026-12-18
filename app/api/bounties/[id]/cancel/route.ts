import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import {
  cancelLiveBountyInvoice,
  ServiceError,
} from "@/lib/server/bounty-service";
import { handleApiError } from "@/lib/server/http";
import {
  getPgBountyById,
  isPgEnabled,
  logPgActivityEvent,
  recordPgPaymentEvent,
  updatePgBountyStatus,
  updatePgHoldInvoiceStatus,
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
          "Only the bounty maintainer may perform this action.",
          403,
          "FORBIDDEN"
        );
      }
      if (
        existing.status === "settled" ||
        existing.invoice?.settlementObserved
      ) {
        throw new ServiceError(
          "Cannot cancel a settled bounty.",
          409,
          "ALREADY_SETTLED"
        );
      }
      const now = new Date().toISOString();
      await updatePgBountyStatus(
        id,
        "cancelled",
        {
          ...existing.timeline,
          terminal: "cancelled",
          terminalNote: "Cancelled by maintainer.",
        },
        now
      );
      if (existing.invoice) {
        await updatePgHoldInvoiceStatus({
          bountyId: id,
          rpcStatus: "Cancelled",
          fixtureState: "illustrative_cancelled",
          fundingConfirmed: false,
          settlementObserved: false,
          note: "Cancelled by maintainer.",
          cancelledAt: now,
        });
        await recordPgPaymentEvent({
          id: `pe-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          bountyId: id,
          eventType: "invoice_cancelled",
          status: "Cancelled",
          referenceId: existing.invoice.paymentHash,
          detail: "Bounty cancelled by maintainer.",
          createdAt: now,
        });
      }
      await logPgActivityEvent({
        id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        category: "payment",
        title: `Bounty #${existing.issueNumber} cancelled`,
        detail: `${existing.repo} · Cancelled by @${session.handle}.`,
        bountyId: id,
        statusLabel: "cancelled",
      });
      const bounty = await getPgBountyById(id);
      return NextResponse.json({ bounty });
    }
    const bounty = await cancelLiveBountyInvoice(id, session.userId);
    return NextResponse.json({ bounty });
  } catch (err) {
    return handleApiError(err);
  }
}
