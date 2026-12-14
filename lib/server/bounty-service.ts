import {
  assertValidShannons,
  parseCkbToShannons,
  shannonsToCkbString,
  shannonsToHex,
} from "@/lib/ckb";
import {
  decryptPreimage,
  encryptPreimage,
  generatePreimageAndHash,
} from "@/lib/server/crypto";
import {
  getContributorPayout,
  getDb,
  getLiveBountyById,
  getLiveBountyByIdempotencyKey,
  logActivityEvent,
  recordPaymentEvent,
  withTransaction,
} from "@/lib/server/db";
import { assertLiveSecuritySecrets, getServerEnv } from "@/lib/server/env";
import { ServiceError } from "@/lib/server/errors";
import {
  assertParsedInvoiceMatchesBounty,
  assertValidFiberNodeNetwork,
  fiberRpc,
  FiberRpcError,
  isInvoiceSettledRpcStatus,
  validateFiberInvoiceFormat,
  type FiberClient,
} from "@/lib/server/fiber-rpc";
import {
  liveGitHubProvider,
  type GitHubVerificationProvider,
} from "@/lib/server/github";
import {
  assertBountyTransition,
  assertValidBranch,
  assertValidDeadline,
  assertValidId,
  assertValidOptionalHttpUrl,
  assertValidPositiveInt,
  assertValidRepo,
} from "@/lib/server/validation";
import type {
  Bounty,
  BountyStatus,
  BountyTimeline,
  CiCheck,
  ContributorPayout,
  Person,
  PullRequest,
  SnapshotPath,
  VerificationRecord,
  VerificationStep,
} from "@/lib/types";

export { ServiceError };

export interface ServiceRuntimeDeps {
  fiberClient?: FiberClient;
  githubProvider?: GitHubVerificationProvider;
  skipEnvConfigGate?: boolean;
}

export interface CreateLiveBountyInput {
  repo: string;
  issueNumber: number;
  issueTitle: string;
  issueUrl?: string | null;
  issueBody: string;
  amountCkb: string;
  deadline: string;
  requireMerge: boolean;
  baseBranch?: string;
  requiredChecks: string[];
  protectedPaths: string[];
  snapshotNote: string;
  maintainerNotes: string;
  mode: "draft" | "awaiting_funding";
  maintainer: Person;
  idempotencyKey?: string;
}

export interface BountyCreateFiberResult {
  configured: boolean;
  invoiceCreated: boolean;
  network: string;
  code: string;
  message: string;
}

function assertMaintainer(bounty: Bounty, actorUserId: string) {
  if (bounty.maintainer.id !== actorUserId) {
    throw new ServiceError(
      "Only the bounty maintainer may perform this action.",
      403,
      "FORBIDDEN"
    );
  }
}

function assertParticipant(bounty: Bounty, actorUserId: string) {
  const isMaintainer = bounty.maintainer.id === actorUserId;
  const isContributor = bounty.contributor?.id === actorUserId;
  if (!isMaintainer && !isContributor) {
    throw new ServiceError(
      "Only the bounty maintainer or assigned contributor may perform this action.",
      403,
      "FORBIDDEN"
    );
  }
}

export async function generateHoldInvoiceForBounty(
  bountyId: string,
  actorUserId: string,
  deps: ServiceRuntimeDeps = {}
): Promise<Bounty> {
  assertValidId(bountyId, "bountyId");
  const env = getServerEnv();
  const fiberClient = deps.fiberClient ?? fiberRpc;

  const bounty = getLiveBountyById(bountyId);
  if (!bounty) {
    throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
  }
  assertMaintainer(bounty, actorUserId);

  if (bounty.invoice) {
    // Idempotent return — never generate duplicate hold invoices
    return bounty;
  }

  if (bounty.status !== "awaiting_funding" && bounty.status !== "draft") {
    throw new ServiceError(
      `Cannot create hold invoice when bounty status is '${bounty.status}'.`,
      409,
      "INVALID_TRANSITION"
    );
  }

  if (!deps.skipEnvConfigGate) {
    if (!env.isFiberConfigured) {
      throw new ServiceError(
        "FIBER_RPC_URL is not configured on the server.",
        503,
        "FIBER_NOT_CONFIGURED"
      );
    }
    if (env.fiberNetwork !== "testnet") {
      throw new ServiceError(
        `Configured Fiber network '${env.fiberNetwork}' is unsupported; expected testnet.`,
        400,
        "INVALID_FIBER_NETWORK"
      );
    }
    assertLiveSecuritySecrets();
  }

  const amountShannons = assertValidShannons(bounty.amountShannons ?? "");
  const displayCkb = shannonsToCkbString(amountShannons);

  const nodeInfo = await fiberClient.getNodeInfo();
  assertValidFiberNodeNetwork(nodeInfo, env.fiberNetwork);

  const { preimageHex, paymentHashHex } = generatePreimageAndHash();
  const encryptedPreimage = encryptPreimage(preimageHex);
  const expirySeconds = Math.max(
    3600,
    Math.floor((Date.parse(bounty.deadline) - Date.now()) / 1000)
  );
  const amountHex = shannonsToHex(amountShannons);

  const rpcRes = await fiberClient.createHoldInvoice({
    amountHex,
    description: `MergeMint ${bounty.repo} #${bounty.issueNumber} (${displayCkb} CKB)`,
    expirySeconds,
    paymentHash: paymentHashHex,
  });

  const now = new Date().toISOString();
  const invoiceId = `inv-live-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 5)}`;
  const paymentHash = rpcRes.invoice.data.payment_hash || paymentHashHex;
  const expiresAt = new Date(Date.now() + expirySeconds * 1000).toISOString();

  return withTransaction((db) => {
    const existing = db
      .prepare("SELECT id FROM fiber_invoices WHERE bounty_id = ?")
      .get(bountyId) as { id: string } | undefined;
    if (existing) {
      return getLiveBountyById(bountyId)!;
    }

    if (bounty.status === "draft") {
      assertBountyTransition("draft", "awaiting_funding");
      db.prepare(
        `UPDATE bounties SET status = 'awaiting_funding', updated_at = ? WHERE id = ? AND status = 'draft'`
      ).run(now, bountyId);
    }

    db.prepare(
      `INSERT INTO fiber_invoices (
        id, bounty_id, payment_hash, encrypted_preimage, invoice_string,
        amount_cents, amount_shannons, display_ckb, network, rpc_status,
        currency_note, state, funding_confirmed, settlement_observed,
        created_at, expires_at, note
      ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, 'Open', ?, 'awaiting_funding', 0, 0, ?, ?, ?)`
    ).run(
      invoiceId,
      bountyId,
      paymentHash,
      encryptedPreimage,
      rpcRes.invoice_address,
      amountShannons,
      displayCkb,
      env.fiberNetwork,
      `Native CKB (${env.fiberNetwork} ${env.fiberCurrency}) hold invoice`,
      now,
      expiresAt,
      `Hold invoice created (${displayCkb} CKB / ${amountShannons} Shannons). Awaiting incoming payment.`
    );

    recordPaymentEvent({
      bountyId,
      direction: "incoming_hold",
      eventType: "invoice_created",
      referenceId: invoiceId,
      amountShannons,
      status: "Open",
      detail: `Hold invoice ${invoiceId} created on Fiber ${env.fiberNetwork}${fiberClient.isSimulated ? " (SIMULATED)" : ""}.`,
    });

    logActivityEvent({
      category: "payment",
      title: `Hold invoice created for #${bounty.issueNumber}`,
      detail: `${bounty.repo} · ${displayCkb} CKB (${amountShannons} Shannons) awaiting payment.`,
      bountyId,
      statusLabel: "Awaiting funding",
    });

    return getLiveBountyById(bountyId)!;
  });
}

export async function createLiveBountyWithFiberStatus(
  input: CreateLiveBountyInput,
  deps: ServiceRuntimeDeps = {}
): Promise<{ bounty: Bounty; fiber: BountyCreateFiberResult }> {
  const env = getServerEnv();
  const github = deps.githubProvider ?? liveGitHubProvider;

  const repo = assertValidRepo(input.repo);
  const issueNumber = assertValidPositiveInt(input.issueNumber, "issueNumber");
  const issueTitle = input.issueTitle.trim();
  if (issueTitle.length < 3 || issueTitle.length > 240) {
    throw new ServiceError(
      "issueTitle must be between 3 and 240 characters.",
      400,
      "VALIDATION_ERROR"
    );
  }
  const issueUrl = assertValidOptionalHttpUrl(input.issueUrl);
  const deadline = assertValidDeadline(input.deadline);
  const amountShannons = parseCkbToShannons(input.amountCkb);
  const displayCkb = shannonsToCkbString(amountShannons);
  const baseBranch = assertValidBranch(input.baseBranch);

  const requiredChecks = input.requiredChecks
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 30);
  const protectedPaths = input.protectedPaths
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 30);

  const scopedIdempotencyKey = input.idempotencyKey?.trim()
    ? `${input.maintainer.id}:${assertValidId(input.idempotencyKey.trim(), "idempotencyKey")}`
    : null;

  if (scopedIdempotencyKey) {
    const existing = getLiveBountyByIdempotencyKey(scopedIdempotencyKey);
    if (existing) {
      return await resolvePostPersistFiber(existing, input.mode, deps);
    }
  }

  // Capture resolved base_commit_sha and protected file digests when GitHub App is configured
  let baseCommitSha: string | null = null;
  const snapshotDigests: Record<string, string | null> = {};
  const canQueryGitHub = deps.skipEnvConfigGate
    ? Boolean(deps.githubProvider)
    : env.isGitHubAppConfigured;

  if (canQueryGitHub && protectedPaths.length > 0) {
    baseCommitSha = await github.getBranchHeadSha(repo, baseBranch);
    for (const p of protectedPaths) {
      const lookup = await github.getFileSha256AtRef(repo, p, baseCommitSha);
      snapshotDigests[p] = lookup.status === "ok" ? lookup.sha256 : null;
    }
  }

  const now = new Date().toISOString();
  const bountyId = `bty-live-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const timeline: BountyTimeline = {
    reached: ["created"],
    current: "created",
    terminal: null,
    terminalNote: null,
  };

  const persisted = withTransaction((db) => {
    if (scopedIdempotencyKey) {
      const concurrent = getLiveBountyByIdempotencyKey(scopedIdempotencyKey);
      if (concurrent) return concurrent;
    }

    db.prepare(
      `INSERT INTO bounties (
        id, source, repo, issue_number, issue_title, issue_url, issue_body,
        reward_cents, amount_shannons, display_ckb, currency,
        deadline, status, maintainer_json, contributor_json,
        acceptance_json, pull_request_json, timeline_json, terminal_confirmed,
        idempotency_key, created_at, updated_at
      ) VALUES (?, 'live', ?, ?, ?, ?, ?, 0, ?, ?, 'CKB', ?, ?, ?, NULL, ?, NULL, ?, 0, ?, ?, ?)`
    ).run(
      bountyId,
      repo,
      issueNumber,
      issueTitle,
      issueUrl,
      input.issueBody.trim(),
      amountShannons,
      displayCkb,
      deadline,
      input.mode,
      JSON.stringify(input.maintainer),
      JSON.stringify({
        requireMerge: input.requireMerge,
        baseBranch,
        requiredChecks,
        protectedPaths,
        snapshotNote: input.snapshotNote,
        maintainerNotes: input.maintainerNotes,
      }),
      JSON.stringify(timeline),
      scopedIdempotencyKey,
      now,
      now
    );

    db.prepare(
      `INSERT INTO acceptance_snapshots (id, bounty_id, base_commit_sha, digests_json, created_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(
      `snap-${Date.now().toString(36)}`,
      bountyId,
      baseCommitSha,
      JSON.stringify(snapshotDigests),
      now
    );

    logActivityEvent({
      category: "bounty",
      title: `Bounty created for ${repo} #${issueNumber}`,
      detail:
        input.mode === "draft"
          ? `Saved as draft (${displayCkb} CKB).`
          : `Saved awaiting funding (${displayCkb} CKB / ${amountShannons} Shannons).`,
      bountyId,
      statusLabel: input.mode === "draft" ? "Draft" : "Awaiting funding",
    });

    return getLiveBountyById(bountyId)!;
  });

  return await resolvePostPersistFiber(persisted, input.mode, deps);
}

async function resolvePostPersistFiber(
  bounty: Bounty,
  mode: "draft" | "awaiting_funding",
  deps: ServiceRuntimeDeps
): Promise<{ bounty: Bounty; fiber: BountyCreateFiberResult }> {
  const env = getServerEnv();

  if (mode === "draft") {
    return {
      bounty,
      fiber: {
        configured: env.isFiberConfigured,
        invoiceCreated: false,
        network: env.fiberNetwork,
        code: "DRAFT_SAVED",
        message: "Bounty persisted as a draft without creating a Fiber hold invoice.",
      },
    };
  }

  if (bounty.invoice) {
    return {
      bounty,
      fiber: {
        configured: true,
        invoiceCreated: true,
        network: env.fiberNetwork,
        code: "INVOICE_CREATED",
        message: "Fiber hold invoice created and awaiting payment.",
      },
    };
  }

  const fiberReady = deps.skipEnvConfigGate
    ? Boolean(deps.fiberClient)
    : env.isFiberConfigured;

  if (!fiberReady) {
    return {
      bounty,
      fiber: {
        configured: false,
        invoiceCreated: false,
        network: env.fiberNetwork,
        code: "FIBER_NOT_CONFIGURED",
        message:
          "Bounty saved in SQLite as awaiting funding. FIBER_RPC_URL is not configured yet, so no Fiber hold invoice was created.",
      },
    };
  }

  try {
    const updated = await generateHoldInvoiceForBounty(
      bounty.id,
      bounty.maintainer.id,
      deps
    );
    return {
      bounty: updated,
      fiber: {
        configured: true,
        invoiceCreated: true,
        network: env.fiberNetwork,
        code: "INVOICE_CREATED",
        message: "Fiber hold invoice created and awaiting incoming payment.",
      },
    };
  } catch (err) {
    const code =
      err instanceof ServiceError || err instanceof FiberRpcError
        ? err.code
        : "FIBER_RPC_ERROR";
    const message =
      err instanceof Error ? err.message : "Failed to create Fiber hold invoice.";
    return {
      bounty: getLiveBountyById(bounty.id)!,
      fiber: {
        configured: true,
        invoiceCreated: false,
        network: env.fiberNetwork,
        code,
        message: `Bounty preserved safely as awaiting funding, but hold invoice creation failed: ${message}`,
      },
    };
  }
}

export async function createLiveBounty(
  input: CreateLiveBountyInput,
  deps: ServiceRuntimeDeps = {}
): Promise<Bounty> {
  const res = await createLiveBountyWithFiberStatus(input, deps);
  return res.bounty;
}

export async function claimLiveBounty(
  bountyId: string,
  contributor: Person
): Promise<Bounty> {
  assertValidId(bountyId, "bountyId");

  return withTransaction((db) => {
    const bounty = getLiveBountyById(bountyId);
    if (!bounty) {
      throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
    }
    if (bounty.maintainer.id === contributor.id) {
      throw new ServiceError(
        "The bounty maintainer cannot claim their own bounty.",
        403,
        "FORBIDDEN"
      );
    }
    assertBountyTransition(bounty.status, "claimed");

    const now = new Date().toISOString();
    const reached = Array.from(
      new Set([...bounty.timeline.reached, "funded", "claimed"])
    );
    const timeline: BountyTimeline = {
      ...bounty.timeline,
      reached: reached as BountyTimeline["reached"],
      current: "claimed",
    };

    const result = db
      .prepare(
        `UPDATE bounties
         SET status = 'claimed', contributor_json = ?, timeline_json = ?, updated_at = ?
         WHERE id = ? AND status = 'funded' AND contributor_json IS NULL`
      )
      .run(
        JSON.stringify(contributor),
        JSON.stringify(timeline),
        now,
        bountyId
      );

    if (result.changes !== 1) {
      throw new ServiceError(
        "Bounty was already claimed or is no longer funded.",
        409,
        "ALREADY_CLAIMED"
      );
    }

    logActivityEvent({
      category: "bounty",
      title: `Issue #${bounty.issueNumber} claimed by @${contributor.handle}`,
      detail: `${bounty.repo} · Contributor locked claim atomically.`,
      bountyId,
      statusLabel: "Claimed",
    });

    return getLiveBountyById(bountyId)!;
  });
}

export async function syncLiveInvoice(
  bountyId: string,
  actorUserId: string,
  deps: ServiceRuntimeDeps = {}
): Promise<Bounty> {
  assertValidId(bountyId, "bountyId");
  const bounty = getLiveBountyById(bountyId);
  if (!bounty) {
    throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
  }
  assertParticipant(bounty, actorUserId);

  if (!bounty.invoice) {
    throw new ServiceError(
      "No Fiber hold invoice is attached to this bounty.",
      400,
      "NO_INVOICE"
    );
  }

  const fiberClient = deps.fiberClient ?? fiberRpc;
  const result = await syncInvoiceWithClient(bountyId, fiberClient, {
    recordUnchanged: true,
  });
  return result.bounty;
}

export async function syncInvoiceWithClient(
  bountyId: string,
  fiberClient: FiberClient,
  options: { recordUnchanged?: boolean } = {}
): Promise<{ bounty: Bounty; changed: boolean; rpcStatus: string }> {
  const bounty = getLiveBountyById(bountyId);
  if (!bounty || !bounty.invoice) {
    throw new ServiceError(
      "No Fiber hold invoice is attached to this bounty.",
      400,
      "NO_INVOICE"
    );
  }

  const rpcInvoice = await fiberClient.getInvoice(bounty.invoice.paymentHash);
  const now = new Date().toISOString();

  const updated = withTransaction((db) => {
    const fresh = getLiveBountyById(bountyId)!;
    let nextStatus: BountyStatus = fresh.status;
    let invState = fresh.invoice!.state;
    let fundingConfirmed = fresh.invoice!.fundingConfirmed;
    let settlementObserved = fresh.invoice!.settlementObserved;
    let terminalConfirmed = fresh.terminalConfirmed;
    const timeline: BountyTimeline = { ...fresh.timeline };

    if (rpcInvoice.status === "Received") {
      invState = "illustrative_held";
      fundingConfirmed = true;
      if (fresh.status === "awaiting_funding") {
        assertBountyTransition(fresh.status, "funded");
        nextStatus = "funded";
        timeline.reached = Array.from(new Set([...timeline.reached, "funded"]));
        timeline.current = "funded";
      }
    } else if (isInvoiceSettledRpcStatus(rpcInvoice.status)) {
      invState = "illustrative_settled";
      fundingConfirmed = true;
      settlementObserved = true;
      if (fresh.status !== "settled") {
        assertBountyTransition(fresh.status, "settled");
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
      }
    } else if (rpcInvoice.status === "Cancelled") {
      invState = "illustrative_cancelled";
      if (fresh.status !== "cancelled") {
        assertBountyTransition(fresh.status, "cancelled");
        nextStatus = "cancelled";
      }
      terminalConfirmed = true;
      timeline.terminal = "cancelled";
      timeline.terminalNote = "Confirmed cancelled by Fiber node.";
    } else if (rpcInvoice.status === "Expired") {
      invState = "illustrative_expired";
      if (fresh.status !== "expired") {
        assertBountyTransition(fresh.status, "expired");
        nextStatus = "expired";
      }
      terminalConfirmed = true;
      timeline.terminal = "expired";
      timeline.terminalNote = "Confirmed expired by Fiber node.";
    }

    const changed =
      fresh.status !== nextStatus ||
      fresh.invoice!.state !== invState ||
      fresh.invoice!.rpcStatus !== rpcInvoice.status ||
      fresh.invoice!.fundingConfirmed !== fundingConfirmed ||
      fresh.invoice!.settlementObserved !== settlementObserved ||
      fresh.terminalConfirmed !== terminalConfirmed;

    if (!changed && !options.recordUnchanged) {
      return { bounty: fresh, changed: false };
    }

    db.prepare(
      `UPDATE fiber_invoices
       SET state = ?, rpc_status = ?, funding_confirmed = ?, settlement_observed = ?, note = ?
       WHERE bounty_id = ?`
    ).run(
      invState,
      rpcInvoice.status,
      fundingConfirmed ? 1 : 0,
      settlementObserved ? 1 : 0,
      `Synced from Fiber node: status=${rpcInvoice.status} at ${now}${fiberClient.isSimulated ? " (SIMULATED)" : ""}`,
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

    recordPaymentEvent({
      bountyId,
      direction: "incoming_hold",
      eventType: "invoice_synced",
      referenceId: fresh.invoice!.id,
      amountShannons: fresh.amountShannons ?? null,
      status: rpcInvoice.status,
      detail: `Observed Fiber hold invoice status=${rpcInvoice.status}.`,
    });

    logActivityEvent({
      category: "payment",
      title: `Fiber invoice synced (${rpcInvoice.status})`,
      detail: `${fresh.repo} #${fresh.issueNumber} · Invoice ${fresh.invoice!.id}.`,
      bountyId,
      statusLabel: rpcInvoice.status,
    });

    return { bounty: getLiveBountyById(bountyId)!, changed };
  });

  return { ...updated, rpcStatus: rpcInvoice.status };
}

export async function verifyLiveBountyContribution(
  bountyId: string,
  options: {
    actorUserId?: string;
    trustedWebhook?: boolean;
    prNumberOverride?: number;
  } = {},
  deps: ServiceRuntimeDeps = {}
): Promise<{
  bounty: Bounty;
  verification: VerificationRecord;
}> {
  assertValidId(bountyId, "bountyId");
  const env = getServerEnv();
  if (!deps.skipEnvConfigGate && !env.isGitHubAppConfigured) {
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

  if (!options.trustedWebhook) {
    if (!options.actorUserId) {
      throw new ServiceError("Authentication required.", 401, "UNAUTHORIZED");
    }
    assertParticipant(bounty, options.actorUserId);
  }

  const prNumber = options.prNumberOverride ?? bounty.pullRequest?.number;
  if (!prNumber) {
    throw new ServiceError(
      "No pull request is linked to this bounty.",
      400,
      "NO_PR_LINKED"
    );
  }
  assertValidPositiveInt(prNumber, "prNumber");

  const github = deps.githubProvider ?? liveGitHubProvider;
  const fiberClient = deps.fiberClient ?? fiberRpc;
  const pr = await github.getPullRequest(bounty.repo, prNumber);
  const now = new Date().toISOString();

  const prModel: PullRequest = {
    number: pr.number,
    title: `PR #${pr.number} — ${pr.title}`,
    state: pr.merged ? "merged" : pr.state,
    headSha: pr.head.sha,
    mergeCommit: pr.merge_commit_sha,
  };

  const expectedBaseBranch = bounty.acceptance.baseBranch || "main";
  const issueRefRegex = new RegExp(`#${bounty.issueNumber}\\b`);
  const prText = `${pr.title}\n${pr.body ?? ""}`;
  const isAlreadyLinkedPr = bounty.pullRequest?.number === pr.number;
  const issueLinked = isAlreadyLinkedPr || issueRefRegex.test(prText);
  const targetBranchValid = pr.base.ref === expectedBaseBranch;

  const steps: VerificationStep[] = [
    {
      id: "s1",
      label: "Waiting for GitHub event",
      status: "passed",
      detail: `Evaluation triggered for ${bounty.repo} PR #${pr.number}`,
    },
    {
      id: "s2",
      label: "Fetching PR data",
      status: issueLinked && targetBranchValid ? "passed" : "failed",
      detail: !issueLinked
        ? `PR #${pr.number} does not reference issue #${bounty.issueNumber}`
        : !targetBranchValid
          ? `PR targets '${pr.base.ref}', expected '${expectedBaseBranch}'`
          : `PR #${pr.number} linked to #${bounty.issueNumber} targeting '${expectedBaseBranch}'`,
    },
  ];

  const isMerged =
    !bounty.acceptance.requireMerge ||
    (pr.merged && Boolean(pr.merge_commit_sha));
  steps.push({
    id: "s3",
    label: "Checking merge status",
    status: isMerged ? "passed" : pr.state === "closed" ? "failed" : "pending",
    detail: pr.merged
      ? `Merged at ${pr.merge_commit_sha}`
      : pr.state === "closed"
        ? "Pull request was closed without merging"
        : "Pull request is not merged yet",
  });

  // Check CI strictly on merge_commit_sha when merge is required, or head.sha if open/pending preview
  const targetSha =
    pr.merged && pr.merge_commit_sha ? pr.merge_commit_sha : pr.head.sha;
  const [runList, commitStatuses] = await Promise.all([
    github.getCheckRunsForCommit(bounty.repo, targetSha),
    github.getCommitStatuses(bounty.repo, targetSha),
  ]);

  const checks: CiCheck[] = bounty.acceptance.requiredChecks.map((reqName) => {
    const checkMatches = runList.filter((r) => r.name === reqName);
    const latestCheck =
      checkMatches.length > 0
        ? checkMatches[checkMatches.length - 1]
        : undefined;

    if (latestCheck) {
      if (latestCheck.status !== "completed") {
        return {
          name: reqName,
          status: "pending",
          detail: `Check run status: ${latestCheck.status}`,
        };
      }
      if (latestCheck.conclusion === "success") {
        return {
          name: reqName,
          status: "passed",
          detail: `Passed on commit ${targetSha.slice(0, 8)}`,
        };
      }
      return {
        name: reqName,
        status: "failed",
        detail: `Conclusion: ${latestCheck.conclusion ?? "unknown"}`,
      };
    }

    // Fallback to GitHub Commit Statuses API
    const statusMatch = commitStatuses.find((s) => s.context === reqName);
    if (statusMatch) {
      if (statusMatch.state === "success") {
        return {
          name: reqName,
          status: "passed",
          detail: `Commit status succeeded on ${targetSha.slice(0, 8)}`,
        };
      }
      if (statusMatch.state === "pending") {
        return {
          name: reqName,
          status: "pending",
          detail: `Commit status pending on ${targetSha.slice(0, 8)}`,
        };
      }
      return {
        name: reqName,
        status: "failed",
        detail: `Commit status: ${statusMatch.state}`,
      };
    }

    return {
      name: reqName,
      status: "failed",
      detail: `Required check '${reqName}' missing on commit ${targetSha.slice(0, 8)}`,
    };
  });

  const anyCheckFailed = checks.some((c) => c.status === "failed");
  const anyCheckPending = checks.some((c) => c.status === "pending");
  const allChecksPassed =
    bounty.acceptance.requiredChecks.length === 0 ||
    checks.every((c) => c.status === "passed");

  steps.push({
    id: "s4",
    label: "Checking CI results",
    status: anyCheckFailed ? "failed" : anyCheckPending ? "pending" : "passed",
    detail: `${checks.filter((c) => c.status === "passed").length}/${checks.length} required checks passed`,
  });

  // Snapshot comparison against baseline digests
  const db = getDb();
  const snapRow = db
    .prepare(
      "SELECT base_commit_sha, digests_json FROM acceptance_snapshots WHERE bounty_id = ?"
    )
    .get(bountyId) as
    | { base_commit_sha: string | null; digests_json: string }
    | undefined;
  const baseline = snapRow
    ? (JSON.parse(snapRow.digests_json) as Record<string, string | null>)
    : {};

  const snapshotPaths: SnapshotPath[] = [];
  let missingBaseline = false;

  for (const p of bounty.acceptance.protectedPaths) {
    const expected = baseline[p];
    if (!expected) {
      missingBaseline = true;
      snapshotPaths.push({
        path: p,
        expected: "missing_baseline",
        actual: null,
        matched: false,
      });
      continue;
    }

    const lookup = await github.getFileSha256AtRef(bounty.repo, p, targetSha);
    if (lookup.status === "missing") {
      snapshotPaths.push({
        path: p,
        expected,
        actual: "deleted_or_missing",
        matched: false,
      });
    } else if (lookup.status === "error") {
      snapshotPaths.push({
        path: p,
        expected,
        actual: `lookup_error:${lookup.message}`,
        matched: false,
      });
    } else {
      snapshotPaths.push({
        path: p,
        expected,
        actual: lookup.sha256,
        matched: expected === lookup.sha256,
      });
    }
  }

  const snapshotMismatch =
    missingBaseline || snapshotPaths.some((p) => p.matched === false);
  const snapshotAllMatched =
    !missingBaseline && snapshotPaths.every((p) => p.matched === true);

  steps.push({
    id: "s5",
    label: "Comparing acceptance snapshot",
    status: snapshotMismatch ? "failed" : "passed",
    detail: missingBaseline
      ? "Baseline acceptance snapshot digest is missing"
      : snapshotMismatch
        ? "One or more protected files were modified or deleted"
        : `${snapshotPaths.length}/${snapshotPaths.length} protected paths matched`,
  });

  const failureReasons: string[] = [];
  if (!issueLinked) {
    failureReasons.push(
      `Pull request #${pr.number} is not linked to issue #${bounty.issueNumber}.`
    );
  }
  if (!targetBranchValid) {
    failureReasons.push(
      `Pull request targets '${pr.base.ref}' instead of '${expectedBaseBranch}'.`
    );
  }
  if (bounty.acceptance.requireMerge && !pr.merged) {
    failureReasons.push(
      pr.state === "closed"
        ? "Pull request was closed without merging."
        : "Pull request is not merged yet."
    );
  }
  if (anyCheckFailed) {
    failureReasons.push("One or more required CI checks failed or are missing.");
  }
  if (missingBaseline) {
    failureReasons.push("Missing baseline snapshot digest for protected files.");
  } else if (snapshotMismatch) {
    failureReasons.push(
      "Protected acceptance snapshot files were modified or deleted."
    );
  }

  const passedAll =
    issueLinked &&
    targetBranchValid &&
    isMerged &&
    allChecksPassed &&
    !anyCheckPending &&
    snapshotAllMatched;

  const hardFailed =
    !issueLinked ||
    !targetBranchValid ||
    (!isMerged && pr.state === "closed") ||
    anyCheckFailed ||
    snapshotMismatch;

  const outcome: VerificationRecord["outcome"] = passedAll
    ? "passed"
    : snapshotMismatch && !anyCheckFailed && issueLinked && targetBranchValid
      ? "mismatched"
      : hardFailed
        ? "failed"
        : "in_progress";

  steps.push({
    id: "s6",
    label: "Verification complete",
    status:
      outcome === "passed"
        ? "passed"
        : outcome === "in_progress"
          ? "pending"
          : "failed",
    detail:
      outcome === "passed"
        ? "All verification conditions satisfied"
        : outcome === "in_progress"
          ? "Waiting for merge or pending CI checks"
          : failureReasons.join(" "),
  });

  const settlement: VerificationRecord["settlement"] = passedAll
    ? "authorized"
    : "not_authorized";

  steps.push({
    id: "s7",
    label: "Settlement authorized",
    status: settlement === "authorized" ? "passed" : "skipped",
    detail:
      settlement === "authorized"
        ? "Backend authorized incoming hold-invoice settlement"
        : "Settlement not authorized",
  });

  const verId = `ver-live-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const snapshotResult = {
    status: snapshotMismatch
      ? ("mismatch" as const)
      : ("matched" as const),
    paths: snapshotPaths,
    summary: missingBaseline
      ? "Missing baseline snapshot digest."
      : snapshotMismatch
        ? "Protected paths diverged or were deleted relative to baseline snapshot."
        : "Protected paths matched baseline snapshot.",
  };

  let nextBountyStatus: BountyStatus = bounty.status;
  const timeline: BountyTimeline = {
    ...bounty.timeline,
    reached: Array.from(
      new Set([...bounty.timeline.reached, "pr_submitted"])
    ) as BountyTimeline["reached"],
    current: "pr_submitted",
  };

  if (passedAll) {
    nextBountyStatus = "ready_for_settlement";
    timeline.reached = Array.from(
      new Set([...timeline.reached, "verified", "settlement_authorized"])
    ) as BountyTimeline["reached"];
    timeline.current = "settlement_authorized";
  } else if (
    bounty.status === "funded" ||
    bounty.status === "claimed" ||
    bounty.status === "pr_submitted"
  ) {
    nextBountyStatus = outcome === "in_progress" ? "verifying" : "pr_submitted";
  }

  const initialReceiptPaymentState = !passedAll
    ? "Hold retained (settlement not authorized)"
    : bounty.invoice?.fundingConfirmed
      ? "Settlement authorized (awaiting Fiber settlement confirmation)"
      : "Settlement authorized (awaiting confirmed incoming hold)";

  withTransaction((tx) => {
    tx.prepare(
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

    tx.prepare(
      `UPDATE bounties SET status = ?, pull_request_json = ?, timeline_json = ?, updated_at = ? WHERE id = ?`
    ).run(
      nextBountyStatus,
      JSON.stringify(prModel),
      JSON.stringify(timeline),
      now,
      bountyId
    );

    if (outcome !== "in_progress") {
      // Preserve existing receipt ID on repeated verification; bump version cleanly
      const existingReceipt = tx
        .prepare("SELECT id, version FROM receipts WHERE bounty_id = ?")
        .get(bountyId) as { id: string; version: number } | undefined;

      const receiptOutcome =
        outcome === "passed"
          ? "Verification passed on merge commit."
          : failureReasons.join(" ");

      if (existingReceipt) {
        tx.prepare(
          `UPDATE receipts
           SET verification_id = ?, verification_result = ?, payment_state = ?,
               fiber_reference = ?, outcome = ?, timestamp = ?, version = ?
           WHERE id = ?`
        ).run(
          verId,
          outcome,
          initialReceiptPaymentState,
          bounty.invoice?.id ?? null,
          receiptOutcome,
          now,
          (existingReceipt.version ?? 1) + 1,
          existingReceipt.id
        );
      } else {
        const rcptId = `rcpt-live-${bounty.issueNumber}-${Date.now().toString(36)}`;
        tx.prepare(
          `INSERT INTO receipts (
            id, bounty_id, verification_id, verification_result, payment_state,
            fiber_reference, outcome, timestamp, version
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
        ).run(
          rcptId,
          bountyId,
          verId,
          outcome,
          initialReceiptPaymentState,
          bounty.invoice?.id ?? null,
          receiptOutcome,
          now
        );
      }
    }

    logActivityEvent({
      category: "verification",
      title: `Verification ${outcome} for PR #${pr.number}`,
      detail: `${bounty.repo} #${bounty.issueNumber} · ${initialReceiptPaymentState}`,
      bountyId,
      statusLabel: outcome,
    });
  });

  if (passedAll) {
    const canSettleFiber = deps.skipEnvConfigGate
      ? Boolean(deps.fiberClient)
      : env.isFiberConfigured;
    if (bounty.invoice && canSettleFiber) {
      await settleVerifiedHoldInvoiceInternal(bountyId, fiberClient);
    }
  }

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

/**
 * Shared hold-invoice settlement routine. Invoked ONLY after verification has
 * recorded `settlement = 'authorized'`. Safe to call repeatedly for recovery.
 */
export async function settleVerifiedHoldInvoiceInternal(
  bountyId: string,
  fiberClient: FiberClient
): Promise<{
  bounty: Bounty;
  settled: boolean;
  rpcStatus: string | null;
  error?: string;
}> {
  const db = getDb();
  const env = getServerEnv();
  const bounty = getLiveBountyById(bountyId);
  if (!bounty || !bounty.invoice) {
    throw new ServiceError("Bounty hold invoice not found.", 404, "NOT_FOUND");
  }
  if (bounty.invoice.settlementObserved || bounty.status === "settled") {
    return {
      bounty,
      settled: true,
      rpcStatus: bounty.invoice.rpcStatus ?? "Paid",
    };
  }
  if (!bounty.timeline.reached.includes("settlement_authorized")) {
    throw new ServiceError(
      "Hold invoice cannot be settled until GitHub verification authorizes settlement.",
      409,
      "SETTLEMENT_NOT_AUTHORIZED"
    );
  }
  if (!bounty.invoice.fundingConfirmed) {
    return {
      bounty,
      settled: false,
      rpcStatus: bounty.invoice.rpcStatus ?? "Open",
      error: "Incoming hold invoice is not confirmed Received yet.",
    };
  }

  const invSecretRow = db
    .prepare("SELECT encrypted_preimage FROM fiber_invoices WHERE bounty_id = ?")
    .get(bountyId) as { encrypted_preimage: string } | undefined;
  if (!invSecretRow) {
    throw new ServiceError("Missing encrypted preimage custody record.", 500, "INTERNAL_ERROR");
  }

  const now = new Date().toISOString();
  try {
    const nodeInfo = await fiberClient.getNodeInfo();
    assertValidFiberNodeNetwork(nodeInfo, env.fiberNetwork);

    let checkInv = await fiberClient.getInvoice(bounty.invoice.paymentHash);
    if (!isInvoiceSettledRpcStatus(checkInv.status)) {
      if (checkInv.status !== "Received") {
        await syncInvoiceWithClient(bountyId, fiberClient, { recordUnchanged: true });
        return {
          bounty: getLiveBountyById(bountyId)!,
          settled: false,
          rpcStatus: checkInv.status,
          error: `Invoice status on Fiber is '${checkInv.status}', expected 'Received'.`,
        };
      }

      const preimage = decryptPreimage(invSecretRow.encrypted_preimage);
      try {
        await fiberClient.settleInvoice(bounty.invoice.paymentHash, preimage);
      } catch (err) {
        if (
          !(
            err instanceof FiberRpcError &&
            err.message.toLowerCase().includes("alreadypaid")
          )
        ) {
          throw err;
        }
      }
      checkInv = await fiberClient.getInvoice(bounty.invoice.paymentHash);
    }

    if (isInvoiceSettledRpcStatus(checkInv.status)) {
      const settledBounty = withTransaction((tx) => {
        const fresh = getLiveBountyById(bountyId)!;
        const timeline: BountyTimeline = {
          ...fresh.timeline,
          reached: Array.from(
            new Set([...fresh.timeline.reached, "settled"])
          ) as BountyTimeline["reached"],
          current: "settled",
        };
        if (fresh.status !== "settled") {
          assertBountyTransition(fresh.status, "settled");
        }

        tx.prepare(
          `UPDATE fiber_invoices
           SET state = 'illustrative_settled', rpc_status = ?, funding_confirmed = 1, settlement_observed = 1, note = ?
           WHERE bounty_id = ?`
        ).run(
          checkInv.status,
          `Settled on Fiber node (status=${checkInv.status}) at ${now}${fiberClient.isSimulated ? " (SIMULATED)" : ""}`,
          bountyId
        );

        tx.prepare(
          `UPDATE bounties SET status = 'settled', timeline_json = ?, updated_at = ? WHERE id = ?`
        ).run(JSON.stringify(timeline), now, bountyId);

        tx.prepare(
          `UPDATE receipts SET payment_state = ? WHERE bounty_id = ?`
        ).run(
          `Incoming hold invoice settled (${checkInv.status}; contributor payout separate)`,
          bountyId
        );

        recordPaymentEvent({
          bountyId,
          direction: "incoming_hold",
          eventType: "invoice_settled",
          referenceId: fresh.invoice!.id,
          amountShannons: fresh.amountShannons ?? null,
          status: checkInv.status,
          detail: `Incoming hold invoice settled via preimage release (status=${checkInv.status})${fiberClient.isSimulated ? " (SIMULATED)" : ""}.`,
        });

        logActivityEvent({
          category: "payment",
          title: `Hold invoice settled for #${fresh.issueNumber}`,
          detail: `${fresh.repo} · Fiber status=${checkInv.status}${fiberClient.isSimulated ? " (SIMULATED)" : ""}.`,
          bountyId,
          statusLabel: "Settled",
        });

        return getLiveBountyById(bountyId)!;
      });

      return {
        bounty: settledBounty,
        settled: true,
        rpcStatus: checkInv.status,
      };
    }

    withTransaction(() => {
      recordPaymentEvent({
        bountyId,
        direction: "incoming_hold",
        eventType: "invoice_settle_pending",
        referenceId: bounty.invoice!.id,
        amountShannons: bounty.amountShannons ?? null,
        status: checkInv.status,
        detail: `settle_invoice invoked; awaiting final Paid status (current=${checkInv.status}).`,
      });
    });

    return {
      bounty: getLiveBountyById(bountyId)!,
      settled: false,
      rpcStatus: checkInv.status,
      error: `Fiber invoice still reports '${checkInv.status}' after settle_invoice.`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Fiber settle_invoice failed";
    withTransaction(() => {
      recordPaymentEvent({
        bountyId,
        direction: "incoming_hold",
        eventType: "invoice_settle_failed",
        referenceId: bounty.invoice!.id,
        amountShannons: bounty.amountShannons ?? null,
        status: err instanceof FiberRpcError ? err.code : "ERROR",
        detail: msg,
      });
    });
    return {
      bounty: getLiveBountyById(bountyId)!,
      settled: false,
      rpcStatus: bounty.invoice.rpcStatus ?? null,
      error: msg,
    };
  }
}

export async function settleLiveHoldInvoice(
  bountyId: string,
  actorUserId: string,
  deps: ServiceRuntimeDeps = {}
): Promise<Bounty> {
  assertValidId(bountyId, "bountyId");
  const env = getServerEnv();
  if (!deps.skipEnvConfigGate && !env.isFiberConfigured) {
    throw new ServiceError(
      "FIBER_RPC_URL is not configured on the server.",
      503,
      "FIBER_NOT_CONFIGURED"
    );
  }
  const bounty = getLiveBountyById(bountyId);
  if (!bounty) {
    throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
  }
  assertParticipant(bounty, actorUserId);

  const res = await settleVerifiedHoldInvoiceInternal(
    bountyId,
    deps.fiberClient ?? fiberRpc
  );
  if (!res.settled && res.error) {
    throw new ServiceError(res.error, 409, "SETTLE_NOT_CONFIRMED");
  }
  return res.bounty;
}

export async function cancelLiveBountyInvoice(
  bountyId: string,
  actorUserId: string,
  deps: ServiceRuntimeDeps = {}
): Promise<Bounty> {
  assertValidId(bountyId, "bountyId");
  const bounty = getLiveBountyById(bountyId);
  if (!bounty) {
    throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
  }
  assertMaintainer(bounty, actorUserId);

  if (!bounty.invoice) {
    throw new ServiceError("Bounty has no invoice to cancel.", 400, "NO_INVOICE");
  }
  if (bounty.status === "settled" || bounty.invoice.settlementObserved) {
    throw new ServiceError(
      "Cannot cancel a bounty whose hold invoice is already settled.",
      409,
      "INVALID_TRANSITION"
    );
  }

  const fiberClient = deps.fiberClient ?? fiberRpc;
  const beforeCheck = await fiberClient.getInvoice(bounty.invoice.paymentHash);
  if (isInvoiceSettledRpcStatus(beforeCheck.status)) {
    await syncInvoiceWithClient(bountyId, fiberClient, { recordUnchanged: true });
    throw new ServiceError(
      "Incoming hold invoice is already Paid on Fiber and cannot be cancelled.",
      409,
      "INVALID_TRANSITION"
    );
  }

  await fiberClient.cancelInvoice(bounty.invoice.paymentHash);
  const check = await fiberClient.getInvoice(bounty.invoice.paymentHash);

  const now = new Date().toISOString();
  const confirmedCancelled = check.status === "Cancelled";
  const nextStatus: BountyStatus = confirmedCancelled
    ? "cancelled"
    : "cancellation_pending";
  assertBountyTransition(bounty.status, nextStatus);

  return withTransaction((db) => {
    const timeline: BountyTimeline = {
      ...bounty.timeline,
      terminal: confirmedCancelled ? "cancelled" : "cancellation_pending",
      terminalNote: confirmedCancelled
        ? "Invoice cancellation confirmed by Fiber node (`Cancelled`). Pending TLCs release according to channel state."
        : `Cancellation requested (Fiber status: ${check.status}).`,
    };

    db.prepare(
      `UPDATE fiber_invoices SET state = ?, rpc_status = ?, note = ? WHERE bounty_id = ?`
    ).run(
      confirmedCancelled ? "illustrative_cancelled" : "cancel_requested",
      check.status,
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

    recordPaymentEvent({
      bountyId,
      direction: "incoming_hold",
      eventType: confirmedCancelled
        ? "invoice_cancelled"
        : "invoice_cancel_requested",
      referenceId: bounty.invoice!.id,
      amountShannons: bounty.amountShannons ?? null,
      status: check.status,
      detail: timeline.terminalNote ?? "Cancellation processed.",
    });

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
  });
}

/**
 * Contributor submits their separate Fiber payout invoice (step 8 prep).
 * Validates invoice format & network (disallows mainnet) without initiating transfer.
 */
export async function submitContributorPayoutInvoice(
  bountyId: string,
  contributorUserId: string,
  payoutInvoice: string,
  deps: ServiceRuntimeDeps = {}
): Promise<ContributorPayout> {
  assertValidId(bountyId, "bountyId");
  const bounty = getLiveBountyById(bountyId);
  if (!bounty) {
    throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
  }
  if (!bounty.contributor || bounty.contributor.id !== contributorUserId) {
    throw new ServiceError(
      "Only the assigned contributor may submit a payout invoice.",
      403,
      "FORBIDDEN"
    );
  }
  if (
    bounty.status === "cancelled" ||
    bounty.status === "expired" ||
    bounty.status === "cancellation_pending"
  ) {
    throw new ServiceError(
      `Cannot submit a payout invoice while bounty is ${bounty.status}.`,
      409,
      "INVALID_TRANSITION"
    );
  }
  const amountShannons = assertValidShannons(bounty.amountShannons ?? "");
  const displayCkb = shannonsToCkbString(amountShannons);
  const env = getServerEnv();
  validateFiberInvoiceFormat(payoutInvoice, env.fiberNetwork);

  let parsedPaymentHash: string | null = null;
  const canParseWithFiber = deps.skipEnvConfigGate
    ? Boolean(deps.fiberClient)
    : env.isFiberConfigured;
  if (canParseWithFiber) {
    const fiberClient = deps.fiberClient ?? fiberRpc;
    const parsed = await fiberClient.parseInvoice(payoutInvoice.trim());
    const verified = assertParsedInvoiceMatchesBounty(
      parsed,
      amountShannons,
      env.fiberNetwork
    );
    parsedPaymentHash = verified.paymentHash;
  }

  const now = new Date().toISOString();
  const idempotencyKey = `payout-${bountyId}`;

  return withTransaction((db) => {
    const existing = getContributorPayout(bountyId);
    if (existing && (existing.status === "paid" || existing.status === "in_flight")) {
      throw new ServiceError(
        `Cannot replace payout invoice while payout is ${existing.status}.`,
        409,
        "PAYOUT_LOCKED"
      );
    }

    if (existing) {
      db.prepare(
        `UPDATE contributor_payouts
         SET payout_invoice = ?, payment_hash = ?, status = 'queued', error_message = NULL, updated_at = ?
         WHERE bounty_id = ?`
      ).run(payoutInvoice.trim(), parsedPaymentHash, now, bountyId);
    } else {
      db.prepare(
        `INSERT INTO contributor_payouts (
          id, bounty_id, contributor_id, amount_shannons, display_ckb, network,
          payout_invoice, payment_hash, idempotency_key, status, error_message, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued', NULL, ?, ?)`
      ).run(
        `pay-${Date.now().toString(36)}`,
        bountyId,
        contributorUserId,
        amountShannons,
        displayCkb,
        env.fiberNetwork,
        payoutInvoice.trim(),
        parsedPaymentHash,
        idempotencyKey,
        now,
        now
      );
    }

    recordPaymentEvent({
      bountyId,
      direction: "outbound_payout",
      eventType: "payout_invoice_submitted",
      referenceId: parsedPaymentHash ?? idempotencyKey,
      amountShannons,
      status: "queued",
      detail: `Contributor @${bounty.contributor!.handle} submitted ${env.fiberNetwork} payout invoice.`,
    });

    return getContributorPayout(bountyId)!;
  });
}

export async function reconcileContributorPayoutWithFiber(
  bountyId: string,
  fiberClient: FiberClient
): Promise<ContributorPayout | null> {
  const payout = getContributorPayout(bountyId);
  if (!payout || payout.status !== "in_flight" || !payout.paymentHash) {
    return payout;
  }

  let statusRes: Awaited<ReturnType<FiberClient["getPayment"]>>;
  try {
    statusRes = await fiberClient.getPayment(payout.paymentHash);
  } catch (err) {
    if (err instanceof FiberRpcError && err.code === "RPC_REJECTED") {
      return payout;
    }
    throw err;
  }

  if (statusRes.status === "Inflight" || statusRes.status === "Created") {
    return payout;
  }

  const finalStatus = statusRes.status === "Success" ? "paid" : "failed";
  const now = new Date().toISOString();

  return withTransaction((db) => {
    const fresh = getContributorPayout(bountyId);
    if (!fresh || fresh.status === "paid") {
      return fresh;
    }

    db.prepare(
      `UPDATE contributor_payouts
       SET status = ?, payment_hash = ?, error_message = ?, updated_at = ?
       WHERE bounty_id = ? AND status != 'paid'`
    ).run(
      finalStatus,
      statusRes.payment_hash || fresh.paymentHash,
      statusRes.failed_error ?? null,
      now,
      bountyId
    );

    recordPaymentEvent({
      bountyId,
      direction: "outbound_payout",
      eventType: finalStatus === "paid" ? "payout_succeeded" : "payout_failed",
      referenceId: statusRes.payment_hash || fresh.paymentHash!,
      amountShannons: fresh.amountShannons,
      status: statusRes.status,
      detail: `Reconciled outbound payout via get_payment: status=${statusRes.status}${fiberClient.isSimulated ? " (SIMULATED)" : ""}.`,
    });

    if (finalStatus === "paid") {
      db.prepare(`UPDATE receipts SET payment_state = ? WHERE bounty_id = ?`).run(
        `Incoming hold settled & contributor paid (${fresh.displayCkb} CKB)${fiberClient.isSimulated ? " [SIMULATED]" : ""}`,
        bountyId
      );
    }

    return getContributorPayout(bountyId);
  });
}

/**
 * Executes the separate outbound payout to the contributor ONLY AFTER the incoming
 * hold invoice is confirmed settled. Verifies network + invoice amount via `parse_invoice`,
 * persists `payment_hash` before sending, and reconciles via `get_payment` to prevent
 * duplicate payouts across retries or restarts.
 */
export async function executeContributorPayout(
  bountyId: string,
  actorUserId: string,
  deps: ServiceRuntimeDeps = {}
): Promise<ContributorPayout> {
  assertValidId(bountyId, "bountyId");
  const env = getServerEnv();
  if (!deps.skipEnvConfigGate && !env.isFiberConfigured) {
    throw new ServiceError(
      "FIBER_RPC_URL is not configured on the server.",
      503,
      "FIBER_NOT_CONFIGURED"
    );
  }

  const bounty = getLiveBountyById(bountyId);
  if (!bounty) {
    throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
  }
  assertMaintainer(bounty, actorUserId);

  if (!bounty.timeline.reached.includes("verified")) {
    throw new ServiceError(
      "Bounty contribution must be verified before executing contributor payout.",
      409,
      "BOUNTY_NOT_VERIFIED"
    );
  }

  if (!bounty.invoice || !bounty.invoice.settlementObserved) {
    throw new ServiceError(
      "Incoming hold invoice must be confirmed settled before executing contributor payout.",
      409,
      "INCOMING_NOT_SETTLED"
    );
  }

  let payout = getContributorPayout(bountyId);
  if (!payout || !payout.payoutInvoice) {
    throw new ServiceError(
      "Contributor must submit a valid Fiber payout invoice first.",
      400,
      "MISSING_PAYOUT_INVOICE"
    );
  }
  const payoutInvoiceStr = payout.payoutInvoice;

  if (payout.status === "paid") {
    return payout;
  }

  const fiberClient = deps.fiberClient ?? fiberRpc;

  if (payout.status === "in_flight") {
    payout = (await reconcileContributorPayoutWithFiber(bountyId, fiberClient)) ?? payout;
    if (payout.status === "paid") {
      return payout;
    }
    if (payout.status === "in_flight") {
      throw new ServiceError(
        "Outbound payout is already in flight on the Fiber network.",
        409,
        "PAYOUT_IN_FLIGHT"
      );
    }
  }

  const nodeInfo = await fiberClient.getNodeInfo();
  assertValidFiberNodeNetwork(nodeInfo, env.fiberNetwork);

  const parsedInvoice = await fiberClient.parseInvoice(payoutInvoiceStr);
  const verifiedInv = assertParsedInvoiceMatchesBounty(
    parsedInvoice,
    payout.amountShannons,
    env.fiberNetwork
  );

  const now = new Date().toISOString();
  const locked = withTransaction((db) => {
    const res = db
      .prepare(
        `UPDATE contributor_payouts
         SET status = 'in_flight', payment_hash = ?, error_message = NULL, updated_at = ?
         WHERE bounty_id = ? AND status IN ('queued', 'failed')`
      )
      .run(verifiedInv.paymentHash, now, bountyId);
    return Number(res.changes) === 1;
  });

  if (!locked) {
    const current = getContributorPayout(bountyId)!;
    if (current.status === "paid") return current;
    throw new ServiceError(
      "Outbound payout is already in flight.",
      409,
      "PAYOUT_IN_FLIGHT"
    );
  }

  try {
    let existingSession: Awaited<ReturnType<FiberClient["getPayment"]>> | null =
      null;
    try {
      existingSession = await fiberClient.getPayment(verifiedInv.paymentHash);
    } catch {
      existingSession = null;
    }

    const paymentRes =
      existingSession && existingSession.status !== "Failed"
        ? existingSession
        : await fiberClient.sendPayment({
            invoice: payoutInvoiceStr,
          });

    const finalStatus =
      paymentRes.status === "Success"
        ? "paid"
        : paymentRes.status === "Failed"
          ? "failed"
          : "in_flight";

    withTransaction((db) => {
      db.prepare(
        `UPDATE contributor_payouts
         SET status = ?, payment_hash = ?, error_message = ?, updated_at = ?
         WHERE bounty_id = ?`
      ).run(
        finalStatus,
        paymentRes.payment_hash || verifiedInv.paymentHash,
        paymentRes.failed_error ?? null,
        new Date().toISOString(),
        bountyId
      );

      recordPaymentEvent({
        bountyId,
        direction: "outbound_payout",
        eventType:
          finalStatus === "paid"
            ? "payout_succeeded"
            : finalStatus === "failed"
              ? "payout_failed"
              : "payout_inflight",
        referenceId: paymentRes.payment_hash || verifiedInv.paymentHash,
        amountShannons: payout!.amountShannons,
        status: paymentRes.status,
        detail: `Outbound send_payment status=${paymentRes.status}${paymentRes.failed_error ? ` (${paymentRes.failed_error})` : ""}${fiberClient.isSimulated ? " (SIMULATED)" : ""}.`,
      });

      if (finalStatus === "paid") {
        db.prepare(
          `UPDATE receipts SET payment_state = ? WHERE bounty_id = ?`
        ).run(
          `Incoming hold settled & contributor paid (${payout!.displayCkb} CKB)${fiberClient.isSimulated ? " [SIMULATED]" : ""}`,
          bountyId
        );
      }
    });

    return getContributorPayout(bountyId)!;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Payout RPC failed";
    withTransaction((db) => {
      db.prepare(
        `UPDATE contributor_payouts SET status = 'failed', error_message = ?, updated_at = ? WHERE bounty_id = ? AND status != 'paid'`
      ).run(msg, new Date().toISOString(), bountyId);

      recordPaymentEvent({
        bountyId,
        direction: "outbound_payout",
        eventType: "payout_failed",
        referenceId: verifiedInv.paymentHash,
        amountShannons: payout!.amountShannons,
        status: "Failed",
        detail: msg,
      });
    });
    throw err;
  }
}
