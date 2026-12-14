import {
  encryptPreimage,
  decryptPreimage,
  generatePreimageAndHash,
} from "@/lib/server/crypto";
import {
  getDb,
  getLiveBountyById,
  logActivityEvent,
} from "@/lib/server/db";
import { getServerEnv } from "@/lib/server/env";
import { fiberRpc, FiberRpcError } from "@/lib/server/fiber-rpc";
import {
  fetchCheckRunsForCommit,
  fetchFileSha256AtRef,
  fetchPullRequestForRepo,
} from "@/lib/server/github";
import type {
  Bounty,
  BountyStatus,
  BountyTimeline,
  CiCheck,
  Person,
  PullRequest,
  SnapshotPath,
  VerificationRecord,
  VerificationStep,
} from "@/lib/types";

export class ServiceError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = "BAD_REQUEST") {
    super(message);
    this.name = "ServiceError";
    this.status = status;
    this.code = code;
  }
}

export interface CreateLiveBountyInput {
  repo: string;
  issueNumber: number;
  issueTitle: string;
  issueUrl?: string | null;
  issueBody: string;
  rewardCents: number;
  deadline: string;
  requireMerge: boolean;
  requiredChecks: string[];
  protectedPaths: string[];
  snapshotNote: string;
  maintainerNotes: string;
  mode: "draft" | "awaiting_funding";
  maintainer: Person;
}

export async function createLiveBounty(
  input: CreateLiveBountyInput
): Promise<Bounty> {
  const env = getServerEnv();
  const db = getDb();

  if (input.mode === "awaiting_funding") {
    if (!env.isFiberConfigured || !env.isPreimageCustodyConfigured) {
      throw new ServiceError(
        "Live hold-invoice creation requires FIBER_RPC_URL and PREIMAGE_ENCRYPTION_KEY on the server. Save as draft or use demo mode.",
        503,
        "FIBER_NOT_CONFIGURED"
      );
    }
  }

  const now = new Date().toISOString();
  const bountyId = `bty-live-${Date.now().toString(36)}`;
  const timeline: BountyTimeline = {
    reached: ["created"],
    current: "created",
    terminal: null,
    terminalNote: null,
  };

  let createdInvoice: {
    id: string;
    paymentHash: string;
    encryptedPreimage: string;
    invoiceString: string;
    expiresAt: string;
  } | null = null;

  if (input.mode === "awaiting_funding") {
    const { preimageHex, paymentHashHex } = generatePreimageAndHash();
    const encryptedPreimage = encryptPreimage(preimageHex);
    const expirySeconds = Math.max(
      3600,
      Math.floor((Date.parse(input.deadline) - Date.now()) / 1000)
    );
    // Amount encoded in smallest unit hex (for testnet demo mapping 1 cent = 100000 shannon equivalent or explicit unit)
    const amountHex = `0x${BigInt(input.rewardCents * 100000).toString(16)}`;

    const rpcRes = await fiberRpc.createHoldInvoice({
      amountHex,
      description: `MergeMint ${input.repo} #${input.issueNumber}`,
      expirySeconds,
      paymentHash: paymentHashHex,
    });

    createdInvoice = {
      id: `inv-live-${Date.now().toString(36)}`,
      paymentHash: rpcRes.invoice.data.payment_hash || paymentHashHex,
      encryptedPreimage,
      invoiceString: rpcRes.invoice_address,
      expiresAt: new Date(Date.now() + expirySeconds * 1000).toISOString(),
    };
  }

  // Capture baseline snapshot digests if GitHub App is configured
  const snapshotDigests: Record<string, string | null> = {};
  if (env.isGitHubAppConfigured && input.protectedPaths.length > 0) {
    for (const p of input.protectedPaths) {
      snapshotDigests[p] = await fetchFileSha256AtRef(input.repo, p, "HEAD");
    }
  }

  db.prepare(
    `INSERT INTO bounties (
      id, source, repo, issue_number, issue_title, issue_url, issue_body,
      reward_cents, deadline, status, maintainer_json, contributor_json,
      acceptance_json, pull_request_json, timeline_json, terminal_confirmed,
      created_at, updated_at
    ) VALUES (?, 'live', ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, NULL, ?, 0, ?, ?)`
  ).run(
    bountyId,
    input.repo.trim(),
    input.issueNumber,
    input.issueTitle.trim(),
    input.issueUrl ?? null,
    input.issueBody.trim(),
    input.rewardCents,
    input.deadline,
    input.mode,
    JSON.stringify(input.maintainer),
    JSON.stringify({
      requireMerge: input.requireMerge,
      requiredChecks: input.requiredChecks,
      protectedPaths: input.protectedPaths,
      snapshotNote: input.snapshotNote,
      maintainerNotes: input.maintainerNotes,
    }),
    JSON.stringify(timeline),
    now,
    now
  );

  db.prepare(
    `INSERT INTO acceptance_snapshots (id, bounty_id, base_commit_sha, digests_json, created_at)
     VALUES (?, ?, NULL, ?, ?)`
  ).run(
    `snap-${Date.now().toString(36)}`,
    bountyId,
    JSON.stringify(snapshotDigests),
    now
  );

  if (createdInvoice) {
    db.prepare(
      `INSERT INTO fiber_invoices (
        id, bounty_id, payment_hash, encrypted_preimage, invoice_string,
        amount_cents, currency_note, state, funding_confirmed,
        settlement_observed, created_at, expires_at, note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'awaiting_funding', 0, 0, ?, ?, ?)`
    ).run(
      createdInvoice.id,
      bountyId,
      createdInvoice.paymentHash,
      createdInvoice.encryptedPreimage,
      createdInvoice.invoiceString,
      input.rewardCents,
      `Fiber ${env.fiberCurrency} hold invoice`,
      now,
      createdInvoice.expiresAt,
      "Live Fiber hold invoice created. Awaiting node confirmation of incoming payment."
    );
  }

  logActivityEvent({
    category: "bounty",
    title: `Live bounty created for ${input.repo} #${input.issueNumber}`,
    detail:
      input.mode === "draft"
        ? "Saved as draft in database."
        : "Hold invoice generated on Fiber node; awaiting funding.",
    bountyId,
    statusLabel: input.mode === "draft" ? "Draft" : "Awaiting funding",
  });

  const saved = getLiveBountyById(bountyId);
  if (!saved) {
    throw new ServiceError("Failed to read created bounty.", 500, "DB_ERROR");
  }
  return saved;
}

export async function claimLiveBounty(
  bountyId: string,
  contributor: Person
): Promise<Bounty> {
  const bounty = getLiveBountyById(bountyId);
  if (!bounty) {
    throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
  }
  if (bounty.status !== "funded") {
    throw new ServiceError(
      "Only funded bounties can be claimed.",
      409,
      "INVALID_STATE"
    );
  }

  const now = new Date().toISOString();
  const reached = Array.from(
    new Set([...bounty.timeline.reached, "funded", "claimed"])
  );
  const timeline: BountyTimeline = {
    ...bounty.timeline,
    reached: reached as BountyTimeline["reached"],
    current: "claimed",
  };

  const db = getDb();
  db.prepare(
    `UPDATE bounties SET status = 'claimed', contributor_json = ?, timeline_json = ?, updated_at = ? WHERE id = ?`
  ).run(JSON.stringify(contributor), JSON.stringify(timeline), now, bountyId);

  logActivityEvent({
    category: "bounty",
    title: `Issue #${bounty.issueNumber} claimed by @${contributor.handle}`,
    detail: `${bounty.repo} · Contributor locked claim.`,
    bountyId,
    statusLabel: "Claimed",
  });

  return getLiveBountyById(bountyId)!;
}

export async function syncLiveInvoice(bountyId: string): Promise<Bounty> {
  const bounty = getLiveBountyById(bountyId);
  if (!bounty) {
    throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
  }
  if (!bounty.invoice) {
    throw new ServiceError(
      "No Fiber hold invoice is attached to this bounty.",
      400,
      "NO_INVOICE"
    );
  }

  const rpcInvoice = await fiberRpc.getInvoice(bounty.invoice.paymentHash);
  const db = getDb();
  const now = new Date().toISOString();

  let nextStatus: BountyStatus = bounty.status;
  let invState = bounty.invoice.state;
  let fundingConfirmed = bounty.invoice.fundingConfirmed;
  let settlementObserved = bounty.invoice.settlementObserved;
  let terminalConfirmed = bounty.terminalConfirmed;
  const timeline: BountyTimeline = { ...bounty.timeline };

  if (rpcInvoice.status === "Received") {
    invState = "illustrative_held";
    fundingConfirmed = true;
    if (bounty.status === "awaiting_funding") {
      nextStatus = "funded";
      timeline.reached = Array.from(new Set([...timeline.reached, "funded"]));
      timeline.current = "funded";
    }
  } else if (rpcInvoice.status === "Settled") {
    invState = "illustrative_settled";
    fundingConfirmed = true;
    settlementObserved = true;
    nextStatus = "settled";
    timeline.reached = Array.from(
      new Set([
        ...timeline.reached,
        "funded",
        "verified",
        "settlement_authorized",
        "settled",
      ])
    );
    timeline.current = "settled";
  } else if (rpcInvoice.status === "Cancelled") {
    invState = "illustrative_cancelled";
    nextStatus = "cancelled";
    terminalConfirmed = true;
    timeline.terminal = "cancelled";
    timeline.terminalNote = "Confirmed cancelled by Fiber node.";
  } else if (rpcInvoice.status === "Expired") {
    invState = "illustrative_expired";
    nextStatus = "expired";
    terminalConfirmed = true;
    timeline.terminal = "expired";
    timeline.terminalNote = "Confirmed expired by Fiber node.";
  }

  db.prepare(
    `UPDATE fiber_invoices
     SET state = ?, funding_confirmed = ?, settlement_observed = ?, note = ?
     WHERE bounty_id = ?`
  ).run(
    invState,
    fundingConfirmed ? 1 : 0,
    settlementObserved ? 1 : 0,
    `Synced from Fiber node: status=${rpcInvoice.status} at ${now}`,
    bountyId
  );

  db.prepare(
    `UPDATE bounties SET status = ?, timeline_json = ?, terminal_confirmed = ?, updated_at = ? WHERE id = ?`
  ).run(
    nextStatus,
    JSON.stringify(timeline),
    terminalConfirmed ? 1 : 0,
    now,
    bountyId
  );

  logActivityEvent({
    category: "payment",
    title: `Fiber invoice synced (${rpcInvoice.status})`,
    detail: `${bounty.repo} #${bounty.issueNumber} · Invoice ${bounty.invoice.id}.`,
    bountyId,
    statusLabel: rpcInvoice.status,
  });

  return getLiveBountyById(bountyId)!;
}

export async function verifyLiveBountyContribution(
  bountyId: string,
  prNumberOverride?: number
): Promise<{
  bounty: Bounty;
  verification: VerificationRecord;
}> {
  const env = getServerEnv();
  if (!env.isGitHubAppConfigured) {
    throw new ServiceError(
      "GITHUB_APP_ID and GITHUB_PRIVATE_KEY are not configured on the server.",
      503,
      "GITHUB_NOT_CONFIGURED"
    );
  }

  const bounty = getLiveBountyById(bountyId);
  if (!bounty) {
    throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
  }

  const prNumber = prNumberOverride ?? bounty.pullRequest?.number;
  if (!prNumber) {
    throw new ServiceError(
      "No pull request is linked to this bounty.",
      400,
      "NO_PR_LINKED"
    );
  }

  const pr = await fetchPullRequestForRepo(bounty.repo, prNumber);
  const now = new Date().toISOString();
  const db = getDb();

  const prModel: PullRequest = {
    number: pr.number,
    title: `PR #${pr.number} — ${pr.title}`,
    state: pr.merged ? "merged" : pr.state,
    headSha: pr.head.sha,
    mergeCommit: pr.merge_commit_sha,
  };

  const steps: VerificationStep[] = [
    {
      id: "s1",
      label: "Waiting for GitHub event",
      status: "passed",
      detail: `Evaluation triggered for PR #${pr.number}`,
    },
    {
      id: "s2",
      label: "Fetching PR data",
      status: "passed",
      detail: `Fetched PR #${pr.number} (${pr.state})`,
    },
  ];

  const isMerged = !bounty.acceptance.requireMerge || (pr.merged && Boolean(pr.merge_commit_sha));
  steps.push({
    id: "s3",
    label: "Checking merge status",
    status: isMerged ? "passed" : "failed",
    detail: pr.merged
      ? `Merged at ${pr.merge_commit_sha}`
      : "Pull request is not merged yet",
  });

  const targetSha = pr.merge_commit_sha || pr.head.sha;
  const runList = await fetchCheckRunsForCommit(bounty.repo, targetSha);
  const checks: CiCheck[] = bounty.acceptance.requiredChecks.map((reqName) => {
    const match = runList.find((r) => r.name === reqName);
    if (!match) {
      return {
        name: reqName,
        status: "pending",
        detail: `Check run '${reqName}' not found on ${targetSha.slice(0, 8)}`,
      };
    }
    if (match.status !== "completed") {
      return {
        name: reqName,
        status: "pending",
        detail: `Check status: ${match.status}`,
      };
    }
    if (match.conclusion === "success") {
      return {
        name: reqName,
        status: "passed",
        detail: `Passed on commit ${targetSha.slice(0, 8)}`,
      };
    }
    return {
      name: reqName,
      status: "failed",
      detail: `Conclusion: ${match.conclusion ?? "unknown"}`,
    };
  });

  const anyCheckFailed = checks.some((c) => c.status === "failed");
  const allChecksPassed =
    checks.length > 0 && checks.every((c) => c.status === "passed");

  steps.push({
    id: "s4",
    label: "Checking CI results",
    status: anyCheckFailed ? "failed" : allChecksPassed ? "passed" : "pending",
    detail: `${checks.filter((c) => c.status === "passed").length}/${checks.length} required checks passed`,
  });

  // Snapshot comparison against baseline digests
  const snapRow = db
    .prepare("SELECT digests_json FROM acceptance_snapshots WHERE bounty_id = ?")
    .get(bountyId) as { digests_json: string } | undefined;
  const baseline = snapRow
    ? (JSON.parse(snapRow.digests_json) as Record<string, string | null>)
    : {};

  const snapshotPaths: SnapshotPath[] = [];
  for (const p of bounty.acceptance.protectedPaths) {
    const expected = baseline[p] ?? "unrecorded";
    const actual = await fetchFileSha256AtRef(bounty.repo, p, targetSha);
    const matched =
      baseline[p] != null && actual != null ? baseline[p] === actual : null;
    snapshotPaths.push({ path: p, expected, actual, matched });
  }

  const snapshotMismatch = snapshotPaths.some((p) => p.matched === false);
  const snapshotAllMatched = snapshotPaths.every((p) => p.matched === true);

  steps.push({
    id: "s5",
    label: "Comparing acceptance snapshot",
    status: snapshotMismatch
      ? "failed"
      : snapshotAllMatched
        ? "passed"
        : "pending",
    detail: snapshotMismatch
      ? "One or more protected files changed"
      : `${snapshotPaths.filter((p) => p.matched).length}/${snapshotPaths.length} protected paths matched`,
  });

  const passedAll = isMerged && allChecksPassed && !snapshotMismatch && snapshotAllMatched;
  const failedAny = !isMerged && pr.state === "closed" ? true : anyCheckFailed || snapshotMismatch;

  const outcome: VerificationRecord["outcome"] = passedAll
    ? "passed"
    : failedAny
      ? "failed"
      : "in_progress";

  const failureReasons: string[] = [];
  if (!isMerged) failureReasons.push("Pull request is not merged.");
  if (anyCheckFailed) failureReasons.push("One or more required CI checks failed.");
  if (snapshotMismatch) {
    failureReasons.push("Protected acceptance snapshot files diverged.");
  }

  steps.push({
    id: "s6",
    label: "Verification complete",
    status:
      outcome === "passed"
        ? "passed"
        : outcome === "failed"
          ? "failed"
          : "not_started",
    detail:
      outcome === "passed"
        ? "All verification conditions satisfied"
        : outcome === "failed"
          ? failureReasons.join(" ")
          : "Waiting for remaining merge/CI completion",
  });

  let settlement: VerificationRecord["settlement"] = "not_authorized";
  let nextBountyStatus: BountyStatus = passedAll
    ? "ready_for_settlement"
    : bounty.status;
  const timeline: BountyTimeline = {
    ...bounty.timeline,
    reached: Array.from(
      new Set([...bounty.timeline.reached, "pr_submitted"])
    ) as BountyTimeline["reached"],
    current: "pr_submitted",
  };

  if (passedAll) {
    settlement = "authorized";
    timeline.reached = Array.from(
      new Set([...timeline.reached, "verified", "settlement_authorized"])
    ) as BountyTimeline["reached"];
    timeline.current = "settlement_authorized";
  }

  steps.push({
    id: "s7",
    label: "Settlement authorized",
    status: settlement === "authorized" ? "passed" : "skipped",
    detail:
      settlement === "authorized"
        ? "Backend authorized settlement"
        : "Not authorized",
  });

  const verId = `ver-live-${Date.now().toString(36)}`;
  const snapshotResult = {
    status: snapshotMismatch
      ? ("mismatch" as const)
      : snapshotAllMatched
        ? ("matched" as const)
        : ("pending" as const),
    paths: snapshotPaths,
    summary: snapshotMismatch
      ? "Protected paths diverged from baseline snapshot."
      : "Protected paths matched baseline snapshot.",
  };

  db.prepare(
    `INSERT INTO verifications (
      id, bounty_id, pr_number, pr_title, merge_state, merge_commit,
      required_workflow, checks_json, snapshot_json, outcome, settlement,
      steps_json, failure_summary, timestamp
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    verId,
    bountyId,
    pr.number,
    prModel.title,
    prModel.state,
    prModel.mergeCommit,
    bounty.acceptance.requiredChecks[0] ?? "github-actions",
    JSON.stringify(checks),
    JSON.stringify(snapshotResult),
    outcome,
    settlement,
    JSON.stringify(steps),
    failureReasons.length > 0 ? failureReasons.join(" ") : null,
    now
  );

  // Attempt Fiber invoice settlement ONLY if passedAll + live funded invoice + FIBER_RPC_URL
  let receiptPaymentState = "Not settled";
  if (passedAll && bounty.invoice && env.isFiberConfigured) {
    const invSecretRow = db
      .prepare(
        "SELECT encrypted_preimage, funding_confirmed FROM fiber_invoices WHERE bounty_id = ?"
      )
      .get(bountyId) as
      | { encrypted_preimage: string; funding_confirmed: number }
      | undefined;

    if (invSecretRow && invSecretRow.funding_confirmed) {
      try {
        const preimage = decryptPreimage(invSecretRow.encrypted_preimage);
        await fiberRpc.settleInvoice(bounty.invoice.paymentHash, preimage);
        const checkInv = await fiberRpc.getInvoice(bounty.invoice.paymentHash);
        if (checkInv.status === "Settled") {
          nextBountyStatus = "settled";
          receiptPaymentState = "Settled via Fiber node";
          timeline.reached = Array.from(
            new Set([...timeline.reached, "settled"])
          ) as BountyTimeline["reached"];
          timeline.current = "settled";

          db.prepare(
            `UPDATE fiber_invoices SET state = 'illustrative_settled', settlement_observed = 1, note = ? WHERE bounty_id = ?`
          ).run(`Settled on Fiber node at ${now}`, bountyId);
        } else {
          receiptPaymentState = `Settlement authorized (Fiber status: ${checkInv.status})`;
        }
      } catch (err) {
        if (err instanceof FiberRpcError) {
          receiptPaymentState = `Settlement authorized (Fiber RPC error: ${err.message})`;
        }
      }
    } else {
      receiptPaymentState = "Settlement authorized (awaiting confirmed hold)";
    }
  }

  db.prepare(
    `UPDATE bounties SET status = ?, pull_request_json = ?, timeline_json = ?, updated_at = ? WHERE id = ?`
  ).run(
    nextBountyStatus,
    JSON.stringify(prModel),
    JSON.stringify(timeline),
    now,
    bountyId
  );

  if (outcome === "passed" || outcome === "failed") {
    const rcptId = `rcpt-live-${bounty.issueNumber}-${Date.now().toString(36)}`;
    db.prepare(
      `INSERT OR REPLACE INTO receipts (
        id, bounty_id, verification_id, verification_result, payment_state,
        fiber_reference, outcome, timestamp
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      rcptId,
      bountyId,
      verId,
      outcome,
      receiptPaymentState,
      bounty.invoice?.id ?? null,
      outcome === "passed"
        ? "Verification passed on merge commit."
        : failureReasons.join(" "),
      now
    );
  }

  logActivityEvent({
    category: "verification",
    title: `Verification ${outcome} for PR #${pr.number}`,
    detail: `${bounty.repo} #${bounty.issueNumber} · ${receiptPaymentState}`,
    bountyId,
    statusLabel: outcome,
  });

  const updated = getLiveBountyById(bountyId)!;
  const verification: VerificationRecord = {
    id: verId,
    source: "live",
    bountyId,
    prNumber: pr.number,
    prTitle: prModel.title,
    mergeState: prModel.state,
    mergeCommit: prModel.mergeCommit,
    requiredWorkflow: bounty.acceptance.requiredChecks[0] ?? "github-actions",
    checks,
    snapshot: snapshotResult,
    outcome,
    settlement,
    timestamp: now,
    steps,
    failureSummary: failureReasons.length > 0 ? failureReasons.join(" ") : null,
  };

  return { bounty: updated, verification };
}

export async function cancelLiveBountyInvoice(bountyId: string): Promise<Bounty> {
  const bounty = getLiveBountyById(bountyId);
  if (!bounty) {
    throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
  }
  if (!bounty.invoice) {
    throw new ServiceError("Bounty has no invoice to cancel.", 400, "NO_INVOICE");
  }

  await fiberRpc.cancelInvoice(bounty.invoice.paymentHash);
  const check = await fiberRpc.getInvoice(bounty.invoice.paymentHash);

  const db = getDb();
  const now = new Date().toISOString();
  const confirmedCancelled = check.status === "Cancelled";
  const nextStatus: BountyStatus = confirmedCancelled
    ? "cancelled"
    : "cancellation_pending";

  const timeline: BountyTimeline = {
    ...bounty.timeline,
    terminal: confirmedCancelled ? "cancelled" : "cancellation_pending",
    terminalNote: confirmedCancelled
      ? "Invoice cancellation confirmed by Fiber node."
      : `Cancellation requested (Fiber status: ${check.status}).`,
  };

  db.prepare(
    `UPDATE fiber_invoices SET state = ?, note = ? WHERE bounty_id = ?`
  ).run(
    confirmedCancelled ? "illustrative_cancelled" : "cancel_requested",
    timeline.terminalNote,
    bountyId
  );

  db.prepare(
    `UPDATE bounties SET status = ?, timeline_json = ?, terminal_confirmed = ?, updated_at = ? WHERE id = ?`
  ).run(
    nextStatus,
    JSON.stringify(timeline),
    confirmedCancelled ? 1 : 0,
    now,
    bountyId
  );

  logActivityEvent({
    category: "payment",
    title: confirmedCancelled
      ? `Invoice cancelled for #${bounty.issueNumber}`
      : `Cancellation requested for #${bounty.issueNumber}`,
    detail: `${bounty.repo} · Fiber status: ${check.status}`,
    bountyId,
    statusLabel: nextStatus,
  });

  return getLiveBountyById(bountyId)!;
}
