import { NextRequest, NextResponse } from "next/server";
import { shannonsToHex } from "@/lib/ckb";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import {
  generateHoldInvoiceForBounty,
  ServiceError,
} from "@/lib/server/bounty-service";
import { encryptPreimage, generatePreimageAndHash } from "@/lib/server/crypto";
import { getServerEnv } from "@/lib/server/env";
import {
  assertValidFiberNodeNetwork,
  fiberRpc,
} from "@/lib/server/fiber-rpc";
import { handleApiError } from "@/lib/server/http";
import {
  getPgBountyById,
  insertPgHoldInvoice,
  isPgEnabled,
  logPgActivityEvent,
  recordPgPaymentEvent,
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
          "Only the bounty maintainer may generate a hold invoice.",
          403,
          "FORBIDDEN"
        );
      }
      if (existing.invoice) {
        return NextResponse.json({ bounty: existing });
      }
      const env = getServerEnv();
      if (!env.isFiberConfigured) {
        throw new ServiceError(
          "Fiber RPC is not configured yet.",
          503,
          "FIBER_NOT_CONFIGURED"
        );
      }
      const info = await fiberRpc.getNodeInfo();
      assertValidFiberNodeNetwork(info, env.fiberNetwork);
      const { preimageHex, paymentHashHex } = generatePreimageAndHash();
      const encryptedPreimage = encryptPreimage(preimageHex);
      const created = await fiberRpc.createHoldInvoice({
        amountHex: shannonsToHex(existing.amountShannons ?? "0"),
        paymentHash: paymentHashHex,
        description: `MergeMint ${existing.repo} #${existing.issueNumber}`,
        expirySeconds: 86400,
      });
      const now = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 86400 * 1000).toISOString();
      const invoiceId = `inv-live-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      await insertPgHoldInvoice({
        id: invoiceId,
        bountyId: id,
        paymentHash: paymentHashHex,
        encryptedPreimage,
        amountShannons: existing.amountShannons ?? "0",
        displayCkb: existing.displayCkb ?? "0",
        invoiceString: created.invoice_address,
        rpcStatus: "Open",
        fixtureState: "awaiting_funding",
        network: env.fiberNetwork,
        note: "Hold invoice generated on Fiber testnet.",
        createdAt: now,
        expiresAt,
      });
      await recordPgPaymentEvent({
        id: `pe-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        bountyId: id,
        eventType: "invoice_created",
        status: "Open",
        referenceId: paymentHashHex,
        detail: `Hold invoice ${invoiceId} created on Fiber ${env.fiberNetwork}.`,
        createdAt: now,
      });
      await logPgActivityEvent({
        id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        category: "payment",
        title: `Hold invoice created for #${existing.issueNumber}`,
        detail: `${existing.repo} · ${existing.displayCkb} CKB awaiting payment.`,
        bountyId: id,
        statusLabel: "Awaiting funding",
      });
      const bounty = await getPgBountyById(id);
      return NextResponse.json({ bounty });
    }
    const bounty = await generateHoldInvoiceForBounty(id, session.userId);
    return NextResponse.json({ bounty });
  } catch (err) {
    return handleApiError(err);
  }
}
