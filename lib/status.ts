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
      return "Finish the draft. No Fiber invoice has been created.";
    case "awaiting_funding":
      return "The sample invoice is waiting for funds. Funding has not been confirmed.";
    case "funded":
      return "A contributor can claim this issue in the demo. No live hold was observed.";
    case "claimed":
      return "Next sample step: open a pull request that references the issue.";
    case "pr_submitted":
      return "Verification stays incomplete until the pull request is merged.";
    case "verifying":
      return "Required checks are still incomplete. Settlement is not authorized.";
    case "ready_for_settlement":
      return "The fixture marks verification as passed and settlement as authorized. No Fiber settlement was observed.";
    case "settled":
      return "The fixture uses an illustrative settled invoice. This is not a payment confirmation.";
    case "cancellation_pending":
      return "Cancellation was requested in the fixture. A refund has not been confirmed.";
    case "cancelled":
      return "The fixture marks this cancellation as confirmed. This app did not observe a Fiber refund.";
    case "expired":
      return "The fixture marks this invoice as expired. Expiry was not observed from a Fiber node.";
    default:
      return "Review the sample record.";
  }
}

export const invoiceStateLabel = {
  not_created: "Not created",
  awaiting_funding: "Awaiting funding",
  illustrative_held: "Illustrative hold",
  illustrative_settled: "Illustrative settled",
  cancel_requested: "Cancellation requested",
  illustrative_cancelled: "Illustrative cancelled",
  illustrative_expired: "Illustrative expired",
} as const;
