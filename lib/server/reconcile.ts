import { timingSafeEqual } from "node:crypto";
import {
  reconcileContributorPayoutWithFiber,
  settleVerifiedHoldInvoiceInternal,
  syncInvoiceWithClient,
} from "@/lib/server/bounty-service";
import {
  getDb,
  getLiveBountyById,
  listLiveBounties,
  logActivityEvent,
  recordPaymentEvent,
  withTransaction,
} from "@/lib/server/db";
import { getServerEnv } from "@/lib/server/env";
import { ServiceError } from "@/lib/server/errors";
import {
  assertValidFiberNodeNetwork,
  fiberRpc,
  type FiberClient,
} from "@/lib/server/fiber-rpc";
import { assertBountyTransition } from "@/lib/server/validation";
import type { Bounty, BountyStatus, BountyTimeline } from "@/lib/types";

let reconcileInFlight = false;

export interface ReconcileDeps {
  fiberClient?: FiberClient;
  now?: () => Date;
}

export interface ReconcileSummary {
  startedAt: string;
  finishedAt: string;
  fiberConfigured: boolean;
  isSimulated: boolean;
  scannedBounties: number;
  invoicesChecked: number;
  invoicesUpdated: number;
  settlementsCompleted: number;
  payoutsReconciled: number;
  expiredCount: number;
  cancellationRequestedCount: number;
  fiberSkipped: number;
  errors: Array<{ bountyId: string; message: string }>;
}

const TERMINAL_STATUSES = new Set<BountyStatus>([
  "settled",
  "cancelled",
  "expired",
]);

function markBountyLocalExpiry(
  bountyId: string,
  expectedStatus: BountyStatus,
  nextStatus: "expired" | "cancellation_pending",
  terminalConfirmed: boolean,
  note: string,
  invState?: "illustrative_expired" | "cancel_requested"
): boolean {
  assertBountyTransition(expectedStatus, nextStatus);
  const nowIso = new Date().toISOString();

  return withTransaction((db) => {
    const fresh = getLiveBountyById(bountyId);
    if (!fresh || fresh.status !== expectedStatus) {
      return false;
    }

    const timeline: BountyTimeline = {
      ...fresh.timeline,
      terminal: nextStatus,
      terminalNote: note,
    };

    const bountyRes = db
      .prepare(
        `UPDATE bounties
         SET status = ?, timeline_json = ?, terminal_confirmed = ?, updated_at = ?
         WHERE id = ? AND status = ?`
      )
      .run(
        nextStatus,
        JSON.stringify(timeline),
        terminalConfirmed ? 1 : 0,
        nowIso,
        bountyId,
        expectedStatus
      );

    if (Number(bountyRes.changes) === 0) {
      return false;
    }

    if (fresh.invoice && invState) {
      db.prepare(
        `UPDATE fiber_invoices SET state = ?, note = ? WHERE bounty_id = ?`
      ).run(invState, note, bountyId);

      recordPaymentEvent({
        bountyId,
        direction: "incoming_hold",
        eventType:
          nextStatus === "expired"
            ? "invoice_expired_local"
            : "invoice_cancel_requested",
        referenceId: fresh.invoice.id,
        amountShannons: fresh.amountShannons ?? null,
        status: nextStatus,
        detail: note,
      });
    }

    logActivityEvent({
      category: fresh.invoice ? "payment" : "bounty",
      title:
        nextStatus === "expired"
          ? `Bounty expired (#${fresh.issueNumber})`
          : `Deadline cancellation pending (#${fresh.issueNumber})`,
      detail: `${fresh.repo} · ${note}`,
      bountyId,
      statusLabel: nextStatus,
    });

    return true;
  });
}

export async function reconcilePendingBountiesAndInvoices(
  deps: ReconcileDeps = {}
): Promise<ReconcileSummary> {
  if (reconcileInFlight) {
    throw new ServiceError(
      "Background reconciliation is already running.",
      409,
      "RECONCILE_IN_PROGRESS"
    );
  }

  reconcileInFlight = true;
  const startedAt = (deps.now ? deps.now() : new Date()).toISOString();

  try {
    const env = getServerEnv();
    const hasFiber = Boolean(deps.fiberClient) || env.isFiberConfigured;
    const fiberClient = deps.fiberClient ?? fiberRpc;
    const nowMs = (deps.now ? deps.now() : new Date()).getTime();

    const allBounties = listLiveBounties().filter(
      (b) => !TERMINAL_STATUSES.has(b.status)
    );

    const summary: ReconcileSummary = {
      startedAt,
      finishedAt: startedAt,
      fiberConfigured: env.isFiberConfigured,
      isSimulated: Boolean(deps.fiberClient?.isSimulated),
      scannedBounties: allBounties.length,
      invoicesChecked: 0,
      invoicesUpdated: 0,
      settlementsCompleted: 0,
      payoutsReconciled: 0,
      expiredCount: 0,
      cancellationRequestedCount: 0,
      fiberSkipped: 0,
      errors: [],
    };

    if (hasFiber) {
      const nodeInfo = await fiberClient.getNodeInfo();
      assertValidFiberNodeNetwork(nodeInfo, env.fiberNetwork);
    }

    for (const initialBounty of allBounties) {
      let current: Bounty = initialBounty;

      try {
        // 1. Sync pending Fiber hold invoice state against real Fiber RPC when available
        if (current.invoice) {
          if (hasFiber) {
            summary.invoicesChecked += 1;
            const syncRes = await syncInvoiceWithClient(current.id, fiberClient, {
              recordUnchanged: false,
            });
            current = syncRes.bounty;
            if (syncRes.changed) {
              summary.invoicesUpdated += 1;
            }

            // Retry pending settlement if verification passed & funding is confirmed Received
            if (
              current.status === "ready_for_settlement" &&
              current.timeline.reached.includes("settlement_authorized") &&
              current.invoice!.fundingConfirmed &&
              !current.invoice!.settlementObserved
            ) {
              const settleRes = await settleVerifiedHoldInvoiceInternal(
                current.id,
                fiberClient
              );
              current = settleRes.bounty;
              if (settleRes.settled) {
                summary.settlementsCompleted += 1;
              }
            }

            // If still cancellation_pending and Fiber shows Open or Received, nudge cancelInvoice
            if (
              current.status === "cancellation_pending" &&
              (syncRes.rpcStatus === "Open" || syncRes.rpcStatus === "Received")
            ) {
              await fiberClient.cancelInvoice(current.invoice!.paymentHash);
              const recheck = await syncInvoiceWithClient(current.id, fiberClient, {
                recordUnchanged: false,
              });
              current = recheck.bounty;
              if (recheck.changed) {
                summary.invoicesUpdated += 1;
              }
            }
          } else {
            summary.fiberSkipped += 1;
          }
        }

        if (TERMINAL_STATUSES.has(current.status)) {
          if (current.status === "expired") {
            summary.expiredCount += 1;
          }
          continue;
        }

        // 2. Check bounty deadline and invoice expiry eligibility
        const deadlineMs = Date.parse(current.deadline);
        const deadlineExpired = Number.isFinite(deadlineMs) && deadlineMs <= nowMs;
        const invoiceExpiresMs = current.invoice?.expiresAt
          ? Date.parse(current.invoice.expiresAt)
          : NaN;
        const invoiceExpiredLocally =
          Number.isFinite(invoiceExpiresMs) && invoiceExpiresMs <= nowMs;

        if (current.status === "draft" && deadlineExpired) {
          const changed = markBountyLocalExpiry(
            current.id,
            "draft",
            "expired",
            true,
            "Draft bounty expired after deadline elapsed."
          );
          if (changed) {
            summary.expiredCount += 1;
          }
          continue;
        }

        if (current.invoice && (deadlineExpired || invoiceExpiredLocally)) {
          if (hasFiber) {
            await fiberClient.cancelInvoice(current.invoice.paymentHash);
            const afterCancel = await syncInvoiceWithClient(
              current.id,
              fiberClient,
              { recordUnchanged: false }
            );
            current = afterCancel.bounty;
            if (afterCancel.changed) {
              summary.invoicesUpdated += 1;
            }

            if (current.status === "expired") {
              summary.expiredCount += 1;
            } else if (current.status !== "cancelled") {
              const moved = markBountyLocalExpiry(
                current.id,
                current.status,
                "cancellation_pending",
                false,
                `Deadline or invoice expiry elapsed; cancellation requested (Fiber status: ${afterCancel.rpcStatus}).`,
                "cancel_requested"
              );
              if (moved) {
                summary.cancellationRequestedCount += 1;
              }
            }
          } else if (current.invoice.fundingConfirmed) {
            if (current.status !== "cancellation_pending") {
              const moved = markBountyLocalExpiry(
                current.id,
                current.status,
                "cancellation_pending",
                false,
                "Deadline elapsed while incoming funds are held; Fiber RPC is unconfigured to confirm cancellation.",
                "cancel_requested"
              );
              if (moved) {
                summary.cancellationRequestedCount += 1;
              }
            }
          } else {
            const moved = markBountyLocalExpiry(
              current.id,
              current.status,
              "expired",
              false,
              "Local deadline or invoice expiry elapsed without Fiber RPC verification.",
              "illustrative_expired"
            );
            if (moved) {
              summary.expiredCount += 1;
            }
          }
        }
      } catch (err) {
        summary.errors.push({
          bountyId: initialBounty.id,
          message: err instanceof Error ? err.message : "Reconciliation error",
        });
      }
    }

    // 3. Recover any in_flight outbound contributor payouts via Fiber get_payment
    if (hasFiber) {
      const inFlightRows = getDb()
        .prepare(
          `SELECT bounty_id FROM contributor_payouts WHERE status = 'in_flight' AND payment_hash IS NOT NULL`
        )
        .all() as Array<{ bounty_id: string }>;

      for (const row of inFlightRows) {
        try {
          const updatedPayout = await reconcileContributorPayoutWithFiber(
            row.bounty_id,
            fiberClient
          );
          if (
            updatedPayout &&
            (updatedPayout.status === "paid" || updatedPayout.status === "failed")
          ) {
            summary.payoutsReconciled += 1;
          }
        } catch (err) {
          summary.errors.push({
            bountyId: row.bounty_id,
            message:
              err instanceof Error
                ? err.message
                : "Payout reconciliation error",
          });
        }
      }
    }

    summary.finishedAt = (deps.now ? deps.now() : new Date()).toISOString();
    return summary;
  } finally {
    reconcileInFlight = false;
  }
}

export function isReconcileInFlight(): boolean {
  return reconcileInFlight;
}

export type CronAuthResult =
  | { ok: true }
  | { ok: false; status: 401 | 503; code: string; error: string };

export function verifyCronAuthorizationHeader(
  authHeader: string | null | undefined
): CronAuthResult {
  const env = getServerEnv();
  if (!env.hasValidCronSecret) {
    return {
      ok: false,
      status: 503,
      code: "CRON_NOT_CONFIGURED",
      error:
        "CRON_SECRET is not configured on the server (minimum 32 characters required).",
    };
  }

  const header = authHeader ?? "";
  const prefix = "Bearer ";
  if (!header.startsWith(prefix)) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      error: "Missing Bearer CRON_SECRET token.",
    };
  }

  const supplied = Buffer.from(header.slice(prefix.length).trim(), "utf8");
  const expected = Buffer.from(env.cronSecret, "utf8");
  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      error: "Invalid CRON_SECRET token.",
    };
  }

  return { ok: true };
}
