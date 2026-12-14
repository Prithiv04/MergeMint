import { ServiceError } from "@/lib/server/errors";
import type { BountyStatus } from "@/lib/types";

const ID_PATTERN = /^[a-zA-Z0-9_-]{3,80}$/;
const REPO_PATTERN = /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/;

export function assertValidId(value: string, label = "id"): string {
  if (!value || !ID_PATTERN.test(value)) {
    throw new ServiceError(
      `Invalid ${label} format.`,
      400,
      "INVALID_ID"
    );
  }
  return value;
}

export function assertValidRepo(repo: string): string {
  const trimmed = repo.trim();
  if (!REPO_PATTERN.test(trimmed) || trimmed.length > 140) {
    throw new ServiceError(
      "Repository must be in 'owner/repo' format.",
      400,
      "INVALID_REPO"
    );
  }
  return trimmed;
}

export function assertValidBranch(branch: string | undefined): string {
  const trimmed = (branch ?? "main").trim();
  if (
    !trimmed ||
    trimmed.length > 120 ||
    /\s|\.\./.test(trimmed) ||
    trimmed.startsWith("/") ||
    trimmed.endsWith("/")
  ) {
    throw new ServiceError(
      "Target base branch must be a valid Git branch name.",
      400,
      "VALIDATION_ERROR"
    );
  }
  return trimmed;
}

export function assertValidOptionalHttpUrl(
  url: string | null | undefined
): string | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ServiceError("Invalid issueUrl format.", 400, "VALIDATION_ERROR");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new ServiceError(
      "issueUrl must use http or https protocol.",
      400,
      "VALIDATION_ERROR"
    );
  }
  return trimmed;
}

export function assertValidPositiveInt(
  value: unknown,
  label: string,
  max = 10_000_000
): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value <= 0 ||
    value > max
  ) {
    throw new ServiceError(
      `${label} must be a positive integer <= ${max}.`,
      400,
      "VALIDATION_ERROR"
    );
  }
  return value;
}

export function assertValidDeadline(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) {
    throw new ServiceError("Invalid deadline timestamp.", 400, "VALIDATION_ERROR");
  }
  if (ts <= Date.now()) {
    throw new ServiceError(
      "Deadline must be in the future.",
      400,
      "INVALID_DEADLINE"
    );
  }
  return new Date(ts).toISOString();
}

const ALLOWED_TRANSITIONS: Record<BountyStatus, BountyStatus[]> = {
  draft: ["awaiting_funding", "cancelled", "expired"],
  awaiting_funding: ["funded", "cancellation_pending", "cancelled", "expired"],
  funded: ["claimed", "cancellation_pending", "cancelled", "expired"],
  claimed: [
    "pr_submitted",
    "verifying",
    "ready_for_settlement",
    "cancellation_pending",
    "cancelled",
    "expired",
  ],
  pr_submitted: [
    "verifying",
    "ready_for_settlement",
    "settled",
    "cancellation_pending",
    "cancelled",
    "expired",
  ],
  verifying: [
    "pr_submitted",
    "ready_for_settlement",
    "settled",
    "cancellation_pending",
    "cancelled",
    "expired",
  ],
  ready_for_settlement: [
    "settled",
    "cancellation_pending",
    "cancelled",
    "expired",
  ],
  settled: [],
  cancellation_pending: ["cancelled"],
  cancelled: [],
  expired: [],
};

export function assertBountyTransition(from: BountyStatus, to: BountyStatus) {
  if (from === to) return;
  const allowed = ALLOWED_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new ServiceError(
      `Invalid bounty status transition from '${from}' to '${to}'.`,
      409,
      "INVALID_TRANSITION"
    );
  }
}
