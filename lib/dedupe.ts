import type { Bounty, Receipt, VerificationRecord } from "@/lib/types";

function compareIsoDesc(a: string | null | undefined, b: string | null | undefined): number {
  const ta = a ? Date.parse(a) : 0;
  const tb = b ? Date.parse(b) : 0;
  const na = Number.isFinite(ta) ? ta : 0;
  const nb = Number.isFinite(tb) ? tb : 0;
  return nb - na;
}

export function bountyDedupKey(b: Bounty): string {
  return [
    b.repo.trim().toLowerCase(),
    String(b.issueNumber),
    b.issueTitle.trim().toLowerCase(),
    b.amountShannons ?? String(b.rewardCents),
  ].join("::");
}

/**
 * Deduplicate bounty list entries while keeping every distinct issue/reward
 * and preferring the most recently updated record when identical entries exist.
 */
export function dedupeBounties(list: Bounty[]): Bounty[] {
  const sorted = [...list].sort((a, b) => compareIsoDesc(a.updatedAt, b.updatedAt));
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const out: Bounty[] = [];

  for (const b of sorted) {
    if (seenIds.has(b.id)) continue;
    const key = bountyDedupKey(b);
    if (seenKeys.has(key)) continue;
    seenIds.add(b.id);
    seenKeys.add(key);
    out.push(b);
  }

  return out;
}

/**
 * Deduplicate identical verification snapshots while preserving separate
 * verification attempts (different commits, states, outcomes, checks, or snapshots).
 */
export function dedupeVerifications(
  list: VerificationRecord[],
  bounties: Bounty[] = []
): VerificationRecord[] {
  const bountyById = new Map(bounties.map((b) => [b.id, b]));
  const sorted = [...list].sort((a, b) => {
    const cmp = compareIsoDesc(a.timestamp, b.timestamp);
    return cmp !== 0 ? cmp : b.id.localeCompare(a.id);
  });

  const seenIds = new Set<string>();
  const seenAttempts = new Set<string>();
  const out: VerificationRecord[] = [];

  for (const v of sorted) {
    if (seenIds.has(v.id)) continue;
    const linked = bountyById.get(v.bountyId);
    const scope = linked ? linked.repo.trim().toLowerCase() : v.bountyId;
    const checksSig = [...v.checks]
      .map((c) => `${c.name}:${c.status}`)
      .sort()
      .join(",");
    const pathsSig = [...v.snapshot.paths]
      .map((p) => `${p.path}:${p.expected}:${p.actual ?? ""}:${String(p.matched)}`)
      .sort()
      .join(",");

    const attemptKey = [
      scope,
      String(v.prNumber),
      v.prTitle.trim().toLowerCase(),
      v.mergeState,
      v.mergeCommit ?? "",
      v.requiredWorkflow.trim().toLowerCase(),
      v.outcome,
      v.settlement,
      v.failureSummary?.trim() ?? "",
      checksSig,
      v.snapshot.status,
      pathsSig,
    ].join("|");

    if (seenAttempts.has(attemptKey)) continue;
    seenIds.add(v.id);
    seenAttempts.add(attemptKey);
    out.push(v);
  }

  return out;
}

/**
 * Deduplicate receipts corresponding to identical bounty/outcome snapshots,
 * keeping the receipt linked to the canonical bounty record when present.
 */
export function dedupeReceipts(
  list: Receipt[],
  bounties: Bounty[] = []
): Receipt[] {
  const bountyById = new Map(bounties.map((b) => [b.id, b]));
  const sorted = [...list].sort((a, b) => compareIsoDesc(a.timestamp, b.timestamp));
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const out: Receipt[] = [];

  for (const r of sorted) {
    if (seenIds.has(r.id)) continue;
    const linked = bountyById.get(r.bountyId);
    const scopeKey = linked ? bountyDedupKey(linked) : r.bountyId;
    const receiptKey = [
      scopeKey,
      r.verificationResult,
      r.paymentState,
      String(r.version ?? 1),
    ].join("|");

    if (seenKeys.has(receiptKey)) continue;
    seenIds.add(r.id);
    seenKeys.add(receiptKey);
    out.push(r);
  }

  return out;
}
