import type { Bounty, BountyStatus, TimelineKey } from "@/lib/types";

export const statusOrder: BountyStatus[] = [
  "draft",
  "awaiting_funding",
  "funded",
  "claimed",
  "pr_submitted",
  "verifying",
  "ready_for_settlement",
  "settled",
  "cancellation_pending",
  "cancelled",
  "expired",
];

export const statusLabel: Record<BountyStatus, string> = {
  draft: "Draft",
  awaiting_funding: "Awaiting funding",
  funded: "Funded",
  claimed: "Claimed",
  pr_submitted: "PR submitted",
  verifying: "Verifying",
  ready_for_settlement: "Ready for settlement",
  settled: "Settled",
  cancellation_pending: "Cancellation pending",
  cancelled: "Cancelled",
  expired: "Expired",
};

export type StatusTone = "neutral" | "blue" | "mint" | "emerald" | "sand" | "rose";

export const statusTone: Record<BountyStatus, StatusTone> = {
  draft: "neutral",
  awaiting_funding: "sand",
  funded: "emerald",
  claimed: "blue",
  pr_submitted: "sand",
  verifying: "blue",
  ready_for_settlement: "emerald",
  settled: "emerald",
  cancellation_pending: "rose",
  cancelled: "rose",
  expired: "neutral",
};

export const timelineSteps: { key: TimelineKey; label: string }[] = [
  { key: "created", label: "Created" },
  { key: "funded", label: "Funded" },
  { key: "claimed", label: "Claimed" },
  { key: "pr_submitted", label: "PR submitted" },
  { key: "verified", label: "Verified" },
  { key: "settlement_authorized", label: "Settlement authorized" },
  { key: "settled", label: "Settled" },
];

export function nextAction(bounty: Bounty) {
  switch (bounty.status) {
    case "draft":
      return "Complete the bounty configuration and generate a Fiber hold invoice to request funding.";
    case "awaiting_funding":
      return "Waiting for incoming Fiber hold-invoice payment confirmation from a maintainer wallet.";
    case "funded":
      return "Incoming hold invoice confirmed. Ready for a contributor to claim this issue.";
    case "claimed":
      return "Issue claimed. Submit a pull request referencing this issue against the base branch.";
    case "pr_submitted":
      return "Pull request linked. Verification completes after the pull request is merged.";
    case "verifying":
      return "Evaluating merge state, required CI checks, and acceptance snapshot hashes.";
    case "ready_for_settlement":
      return "All acceptance checks passed. Ready to settle the incoming Fiber hold invoice.";
    case "settled":
      return "Incoming hold invoice settled. Outbound contributor payout proceeds separately after payout invoice submission.";
    case "cancellation_pending":
      return "Cancellation requested on the hold invoice. Awaiting Fiber node confirmation.";
    case "cancelled":
      return "Bounty cancelled and hold invoice closed.";
    case "expired":
      return "Bounty deadline or hold invoice expired.";
    default:
      return "Inspect bounty details and verification status.";
  }
}

export const invoiceStateLabel = {
  not_created: "Not created",
  awaiting_funding: "Awaiting funding",
  illustrative_held: "Payment held",
  illustrative_settled: "Settled",
  cancel_requested: "Cancellation requested",
  illustrative_cancelled: "Cancelled",
  illustrative_expired: "Expired",
} as const;
