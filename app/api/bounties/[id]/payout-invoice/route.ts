import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import {
  ServiceError,
  submitContributorPayoutInvoice,
} from "@/lib/server/bounty-service";
import { handleApiError } from "@/lib/server/http";
import {
  getPgBountyById,
  getPgContributorPayout,
  isPgEnabled,
  logPgActivityEvent,
  upsertPgContributorPayout,
} from "@/lib/server/pg";
import { validateFiberInvoiceFormat } from "@/lib/server/fiber-rpc";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedSession();
    const { id } = await context.params;
    const body = (await req.json().catch(() => null)) as {
      payoutInvoice?: string;
    } | null;

    if (!body || typeof body.payoutInvoice !== "string") {
      throw new ServiceError(
        "payoutInvoice string is required.",
        400,
        "VALIDATION_ERROR"
      );
    }

    if (isPgEnabled()) {
      const existing = await getPgBountyById(id);
      if (!existing) {
        throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
      }
      if (existing.contributor?.id !== session.userId) {
        throw new ServiceError(
          "Only the assigned contributor may submit a payout invoice.",
          403,
          "FORBIDDEN"
        );
      }
      validateFiberInvoiceFormat(body.payoutInvoice, "testnet");
      const cleanInvoice = body.payoutInvoice.trim();
      const now = new Date().toISOString();
      const payoutId = `pay-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      await upsertPgContributorPayout({
        id: payoutId,
        bountyId: id,
        contributorId: session.userId,
        contributorHandle: session.handle || session.name,
        payoutInvoice: cleanInvoice,
        paymentHash: `pending-${id}`,
        amountShannons: existing.amountShannons ?? "0",
        network: "testnet",
        status: "awaiting_payout",
        idempotencyKey: `payout-${id}-${session.userId}`,
        createdAt: now,
        updatedAt: now,
      });
      await logPgActivityEvent({
        id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        category: "payment",
        title: `Contributor payout invoice submitted for #${existing.issueNumber}`,
        detail: `${existing.repo} · @${session.handle} submitted Fiber payout invoice.`,
        bountyId: id,
        statusLabel: "awaiting_payout",
      });
      const payout = await getPgContributorPayout(id);
      return NextResponse.json({ payout });
    }

    const payout = await submitContributorPayoutInvoice(
      id,
      session.userId,
      body.payoutInvoice
    );
    return NextResponse.json({ payout });
  } catch (err) {
    return handleApiError(err);
  }
}
