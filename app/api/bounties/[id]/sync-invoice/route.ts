import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import {
  ServiceError,
  syncLiveInvoice,
} from "@/lib/server/bounty-service";
import { fiberRpc } from "@/lib/server/fiber-rpc";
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
      if (!existing.invoice) {
        throw new ServiceError(
          "No hold invoice exists for this bounty.",
          400,
          "NO_INVOICE"
        );
      }
      const rpcInv = await fiberRpc.getInvoice(existing.invoice.paymentHash);
      const now = new Date().toISOString();
      const fundingConfirmed =
        rpcInv.status === "Received" || rpcInv.status === "Paid";
      const settlementObserved = rpcInv.status === "Paid";
      await updatePgHoldInvoiceStatus({
        bountyId: id,
        rpcStatus: rpcInv.status,
        fixtureState: existing.invoice.state,
        fundingConfirmed,
        settlementObserved,
        note: `Synced with Fiber node (${rpcInv.status}).`,
      });
      if (
        rpcInv.status === "Received" &&
        existing.status === "awaiting_funding"
      ) {
        await updatePgBountyStatus(
          id,
          "funded",
          {
            ...existing.timeline,
            reached: Array.from(
              new Set([...existing.timeline.reached, "funded"])
            ) as typeof existing.timeline.reached,
            current: "funded",
          },
          now
        );
      }
      await recordPgPaymentEvent({
        id: `pe-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        bountyId: id,
        eventType: "invoice_synced",
        status: rpcInv.status,
        referenceId: existing.invoice.paymentHash,
        detail: `Observed Fiber hold invoice status=${rpcInv.status}.`,
        createdAt: now,
      });
      await logPgActivityEvent({
        id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        category: "payment",
        title: `Fiber invoice synced (${rpcInv.status})`,
        detail: `${existing.repo} #${existing.issueNumber} · Invoice ${existing.invoice.id}.`,
        bountyId: id,
        statusLabel: rpcInv.status,
      });
      const bounty = await getPgBountyById(id);
      return NextResponse.json({ bounty });
    }
    const bounty = await syncLiveInvoice(id, session.userId);
    return NextResponse.json({ bounty });
  } catch (err) {
    return handleApiError(err);
  }
}
