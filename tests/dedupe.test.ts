import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  dedupeBounties,
  dedupeReceipts,
  dedupeVerifications,
} from "@/lib/dedupe";
import type { Bounty, Receipt, VerificationRecord } from "@/lib/types";

function makeBounty(overrides: Partial<Bounty>): Bounty {
  return {
    id: "bty-1",
    source: "live",
    localDraft: false,
    repo: "acme/mergemint",
    issueNumber: 101,
    issueTitle: "Pending invoice receives payment",
    issueUrl: null,
    issueBody: "Body",
    rewardCents: 0,
    amountShannons: "200000000",
    displayCkb: "2",
    currency: "CKB",
    deadline: "2027-01-18T00:00:00.000Z",
    status: "funded",
    maintainer: {
      id: "m1",
      name: "Elena",
      handle: "evance",
      role: "Maintainer",
      initials: "EL",
    },
    contributor: null,
    createdAt: "2026-12-14T08:00:00.000Z",
    updatedAt: "2026-12-14T08:00:00.000Z",
    acceptance: {
      requireMerge: true,
      baseBranch: "main",
      requiredChecks: ["ci/unit"],
      protectedPaths: [],
      snapshotNote: "",
      maintainerNotes: "",
    },
    pullRequest: null,
    invoice: null,
    verificationId: null,
    receiptId: null,
    timeline: {
      reached: ["created", "funded"],
      current: "funded",
      terminal: null,
      terminalNote: null,
    },
    terminalConfirmed: false,
    ...overrides,
  };
}

function makeVerification(
  overrides: Partial<VerificationRecord>
): VerificationRecord {
  return {
    id: "ver-1",
    source: "live",
    bountyId: "bty-12-a",
    prNumber: 12,
    prTitle: "PR #12 — Fix issue #12",
    mergeState: "merged",
    mergeCommit: "merge111",
    requiredWorkflow: "ci/unit",
    checks: [{ name: "ci/unit", status: "passed", detail: "Passed" }],
    snapshot: {
      status: "matched",
      summary: "Matched",
      paths: [],
    },
    outcome: "passed",
    settlement: "authorized",
    steps: [],
    failureSummary: null,
    timestamp: "2026-12-14T08:42:39.116Z",
    ...overrides,
  };
}

describe("Workspace list deduplication", () => {
  it("collapses identical duplicate bounties (e.g. repeated #101) while keeping distinct issues and amounts", () => {
    const raw: Bounty[] = [
      makeBounty({
        id: "bty-101-old",
        issueNumber: 101,
        status: "awaiting_funding",
        updatedAt: "2026-12-14T08:13:59.790Z",
      }),
      makeBounty({
        id: "bty-101-mid",
        issueNumber: 101,
        status: "funded",
        updatedAt: "2026-12-14T08:22:30.580Z",
      }),
      makeBounty({
        id: "bty-101-latest",
        issueNumber: 101,
        status: "funded",
        updatedAt: "2026-12-14T08:42:39.138Z",
      }),
      makeBounty({
        id: "bty-101-diff-amount",
        issueNumber: 101,
        status: "funded",
        amountShannons: "500000000",
        displayCkb: "5",
        updatedAt: "2026-12-14T08:40:00.000Z",
      }),
      makeBounty({
        id: "bty-102",
        issueNumber: 102,
        issueTitle: "Another issue",
        status: "funded",
        updatedAt: "2026-12-14T08:42:39.153Z",
      }),
    ];

    const deduped = dedupeBounties(raw);
    assert.equal(deduped.length, 3);
    assert.deepEqual(
      deduped.map((b) => b.id),
      ["bty-102", "bty-101-latest", "bty-101-diff-amount"]
    );
  });

  it("collapses identical repeated verification records while preserving distinct attempts", () => {
    const bounties = [
      makeBounty({
        id: "bty-12-a",
        issueNumber: 12,
        issueTitle: "Payout auth test",
        status: "settled",
      }),
      makeBounty({
        id: "bty-12-b",
        issueNumber: 12,
        issueTitle: "Payout auth test",
        status: "settled",
      }),
    ];

    const raw: VerificationRecord[] = [
      makeVerification({
        id: "ver-older-dup",
        bountyId: "bty-12-a",
        timestamp: "2026-12-14T08:14:31.525Z",
      }),
      makeVerification({
        id: "ver-latest-dup",
        bountyId: "bty-12-b",
        timestamp: "2026-12-14T08:42:39.116Z",
      }),
      makeVerification({
        id: "ver-earlier-failed-attempt",
        bountyId: "bty-12-b",
        outcome: "failed",
        settlement: "not_authorized",
        mergeState: "open",
        mergeCommit: null,
        failureSummary: "Pull request is not merged yet.",
        timestamp: "2026-12-14T08:10:00.000Z",
      }),
      makeVerification({
        id: "ver-other-pr",
        bountyId: "bty-12-b",
        prNumber: 13,
        prTitle: "PR #13 — Alternative fix",
        mergeCommit: "commit222",
        timestamp: "2026-12-14T08:12:00.000Z",
      }),
    ];

    const deduped = dedupeVerifications(raw, bounties);
    assert.equal(deduped.length, 3);
    assert.deepEqual(
      deduped.map((v) => v.id),
      ["ver-latest-dup", "ver-other-pr", "ver-earlier-failed-attempt"]
    );
  });

  it("collapses duplicate receipts tied to identical bounties while preserving distinct results", () => {
    const bounties = [
      makeBounty({
        id: "bty-12-a",
        issueNumber: 12,
        issueTitle: "Payout auth test",
        status: "settled",
      }),
      makeBounty({
        id: "bty-12-b",
        issueNumber: 12,
        issueTitle: "Payout auth test",
        status: "settled",
      }),
    ];

    const raw: Receipt[] = [
      {
        id: "rcpt-1",
        source: "live",
        bountyId: "bty-12-a",
        verificationId: "ver-1",
        verificationResult: "passed",
        paymentState: "Settled",
        fiberReference: "hash-1",
        outcome: "Verified",
        timestamp: "2026-12-14T08:14:31.525Z",
      },
      {
        id: "rcpt-2",
        source: "live",
        bountyId: "bty-12-b",
        verificationId: "ver-2",
        verificationResult: "passed",
        paymentState: "Settled",
        fiberReference: "hash-2",
        outcome: "Verified",
        timestamp: "2026-12-14T08:42:39.116Z",
      },
    ];

    const deduped = dedupeReceipts(raw, bounties);
    assert.equal(deduped.length, 1);
    assert.equal(deduped[0].id, "rcpt-2");
  });
});
