import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { sha256Hex } from "@/lib/server/crypto";
import {
  closeDbForTests,
  getContributorPayout,
  getDb,
  getLiveReceiptBundle,
  listLiveReceipts,
  listPaymentEvents,
} from "@/lib/server/db";
import {
  claimLiveBounty,
  createLiveBounty,
  executeContributorPayout,
  ServiceError,
  submitContributorPayoutInvoice,
  syncLiveInvoice,
  verifyLiveBountyContribution,
} from "@/lib/server/bounty-service";
import { MockFiberClient } from "@/lib/server/fiber-mock";
import type {
  FileDigestLookup,
  GitHubCheckRun,
  GitHubCommitStatus,
  GitHubPrData,
  GitHubVerificationProvider,
} from "@/lib/server/github";
import type { Person } from "@/lib/types";

const MAINTAINER: Person = {
  id: "usr-gh-10",
  name: "Elena",
  handle: "evance",
  role: "Maintainer",
  initials: "EV",
};

const CONTRIBUTOR: Person = {
  id: "usr-gh-20",
  name: "Sara",
  handle: "sokafor",
  role: "Contributor",
  initials: "SO",
};

class MockGitHubProvider implements GitHubVerificationProvider {
  public headSha = "base111111111111111111111111111111111111";
  public pr: GitHubPrData = {
    number: 158,
    title: "Fix checkout timeout #142",
    body: "Resolves #142",
    state: "closed",
    merged: true,
    merge_commit_sha: "merge99999999999999999999999999999999999",
    head: { sha: "head888888888888888888888888888888888888" },
    base: { ref: "main", sha: "base111111111111111111111111111111111111" },
    user: { login: "sokafor", id: 20 },
  };
  public checkRuns: GitHubCheckRun[] = [
    { id: 1, name: "ci/unit", status: "completed", conclusion: "success" },
  ];
  public commitStatuses: GitHubCommitStatus[] = [];
  public filesByRef = new Map<string, FileDigestLookup>();

  async getBranchHeadSha() {
    return this.headSha;
  }
  async getPullRequest() {
    return this.pr;
  }
  async getCheckRunsForCommit() {
    return this.checkRuns;
  }
  async getCommitStatuses() {
    return this.commitStatuses;
  }
  async getFileSha256AtRef(_repo: string, filePath: string, ref: string) {
    return (
      this.filesByRef.get(`${ref}:${filePath}`) ?? { status: "missing" }
    );
  }
}

let tempDir = "";

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mergemint-ver-"));
  process.env.DATABASE_PATH = path.join(tempDir, "test.db");
  process.env.SESSION_SECRET = "test-session-secret-with-more-than-32-chars!!";
  process.env.PREIMAGE_ENCRYPTION_KEY = "test-preimage-key-with-more-than-32-chars!!";
  process.env.FIBER_NETWORK = "testnet";
  closeDbForTests();
  getDb();
});

afterEach(() => {
  closeDbForTests();
  if (tempDir) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

async function setupFundedClaimedBounty(
  mockFiber: MockFiberClient,
  mockGh: MockGitHubProvider,
  protectedPaths = ["tests/acceptance/spec.ts"],
  requiredChecks = ["ci/unit"]
) {
  const bounty = await createLiveBounty(
    {
      repo: "acme/payments",
      issueNumber: 142,
      issueTitle: "Fix checkout timeout",
      issueBody: "Retry jitter fix",
      amountCkb: "10",
      deadline: new Date(Date.now() + 86_400_000).toISOString(),
      requireMerge: true,
      baseBranch: "main",
      requiredChecks,
      protectedPaths,
      snapshotNote: "Locked",
      maintainerNotes: "",
      mode: "awaiting_funding",
      maintainer: MAINTAINER,
    },
    {
      fiberClient: mockFiber,
      githubProvider: mockGh,
      skipEnvConfigGate: true,
    }
  );

  mockFiber.simulateIncomingHoldPayment(bounty.invoice!.paymentHash);
  await syncLiveInvoice(bounty.id, MAINTAINER.id, {
    fiberClient: mockFiber,
    skipEnvConfigGate: true,
  });
  return claimLiveBounty(bounty.id, CONTRIBUTOR);
}

describe("Verification engine, receipt versioning, and hold/payout lifecycle", () => {
  it("passes verification, settles hold invoice, executes idempotent payout, and preserves receipt ID", async () => {
    const mockFiber = new MockFiberClient();
    const mockGh = new MockGitHubProvider();
    const baselineHash = sha256Hex("expect(true).toBe(true);");
    mockGh.filesByRef.set(`${mockGh.headSha}:tests/acceptance/spec.ts`, {
      status: "ok",
      sha256: baselineHash,
    });
    mockGh.filesByRef.set(
      `${mockGh.pr.merge_commit_sha}:tests/acceptance/spec.ts`,
      { status: "ok", sha256: baselineHash }
    );

    const bounty = await setupFundedClaimedBounty(mockFiber, mockGh);

    // Maintainer cannot execute payout before settlement
    await submitContributorPayoutInvoice(
      bounty.id,
      CONTRIBUTOR.id,
      "fibt1contributor0000000000000000000000000000000000"
    );
    await assert.rejects(
      () =>
        executeContributorPayout(bounty.id, MAINTAINER.id, {
          fiberClient: mockFiber,
          skipEnvConfigGate: true,
        }),
      (err: unknown) => err instanceof ServiceError && err.status === 409
    );

    // Verify PR -> settles incoming hold invoice
    const res1 = await verifyLiveBountyContribution(
      bounty.id,
      { trustedWebhook: true, prNumberOverride: 158 },
      { fiberClient: mockFiber, githubProvider: mockGh, skipEnvConfigGate: true }
    );
    assert.equal(res1.verification.outcome, "passed");
    assert.equal(res1.bounty.status, "settled");
    assert.equal(res1.bounty.invoice?.settlementObserved, true);

    const receiptV1 = listLiveReceipts()[0];
    assert.equal(receiptV1.version, 1);

    // Repeated verification preserves existing receipt ID and increments version
    const res2 = await verifyLiveBountyContribution(
      bounty.id,
      { trustedWebhook: true, prNumberOverride: 158 },
      { fiberClient: mockFiber, githubProvider: mockGh, skipEnvConfigGate: true }
    );
    assert.equal(res2.bounty.receiptId, receiptV1.id);
    const receiptV2 = getLiveReceiptBundle(receiptV1.id)!.receipt;
    assert.equal(receiptV2.version, 2);

    // Reject mainnet invoice format
    await assert.rejects(() =>
      submitContributorPayoutInvoice(
        bounty.id,
        CONTRIBUTOR.id,
        "fibb1mainnet0000000000000000000000000000000000"
      )
    );

    // Contributor cannot initiate outbound payout directly (maintainer-only)
    await assert.rejects(
      () =>
        executeContributorPayout(bounty.id, CONTRIBUTOR.id, {
          fiberClient: mockFiber,
          skipEnvConfigGate: true,
        }),
      (err: unknown) => err instanceof ServiceError && err.status === 403
    );

    // Maintainer executes separate outbound contributor payout + verify idempotency
    const payout1 = await executeContributorPayout(bounty.id, MAINTAINER.id, {
      fiberClient: mockFiber,
      skipEnvConfigGate: true,
    });
    assert.equal(payout1.status, "paid");
    assert.equal(payout1.amountShannons, "1000000000");

    const payout2 = await executeContributorPayout(bounty.id, MAINTAINER.id, {
      fiberClient: mockFiber,
      skipEnvConfigGate: true,
    });
    assert.equal(payout2.paymentHash, payout1.paymentHash);

    const events = listPaymentEvents(bounty.id) as Array<{ direction: string }>;
    assert.ok(events.some((e) => e.direction === "incoming_hold"));
    assert.ok(events.some((e) => e.direction === "outbound_payout"));
  });

  it("supports commit statuses fallback when check runs are absent", async () => {
    const mockFiber = new MockFiberClient();
    const mockGh = new MockGitHubProvider();
    mockGh.checkRuns = [];
    mockGh.commitStatuses = [{ context: "ci/unit", state: "success" }];

    const bounty = await setupFundedClaimedBounty(mockFiber, mockGh, [], [
      "ci/unit",
    ]);
    const res = await verifyLiveBountyContribution(
      bounty.id,
      { trustedWebhook: true, prNumberOverride: 158 },
      { fiberClient: mockFiber, githubProvider: mockGh, skipEnvConfigGate: true }
    );
    assert.equal(res.verification.outcome, "passed");
  });

  it("fails on failed CI, missing required checks, deleted or modified protected files, missing baseline, wrong branch, and unlinked issue", async () => {
    // 1. Failed CI
    {
      const mf = new MockFiberClient();
      const gh = new MockGitHubProvider();
      gh.checkRuns = [
        { id: 1, name: "ci/unit", status: "completed", conclusion: "failure" },
      ];
      const b = await setupFundedClaimedBounty(mf, gh, []);
      const r = await verifyLiveBountyContribution(
        b.id,
        { trustedWebhook: true, prNumberOverride: 158 },
        { fiberClient: mf, githubProvider: gh, skipEnvConfigGate: true }
      );
      assert.equal(r.verification.outcome, "failed");
      assert.equal(r.verification.settlement, "not_authorized");
    }

    // 2. Missing required check
    {
      const mf = new MockFiberClient();
      const gh = new MockGitHubProvider();
      gh.checkRuns = [];
      const b = await setupFundedClaimedBounty(mf, gh, []);
      const r = await verifyLiveBountyContribution(
        b.id,
        { trustedWebhook: true, prNumberOverride: 158 },
        { fiberClient: mf, githubProvider: gh, skipEnvConfigGate: true }
      );
      assert.equal(r.verification.outcome, "failed");
      assert.equal(r.verification.settlement, "not_authorized");
    }

    // 3. Deleted protected file
    {
      const mf = new MockFiberClient();
      const gh = new MockGitHubProvider();
      gh.filesByRef.set(`${gh.headSha}:tests/acceptance/spec.ts`, {
        status: "ok",
        sha256: sha256Hex("baseline"),
      });
      // merge commit lookup missing -> deleted
      const b = await setupFundedClaimedBounty(mf, gh);
      const r = await verifyLiveBountyContribution(
        b.id,
        { trustedWebhook: true, prNumberOverride: 158 },
        { fiberClient: mf, githubProvider: gh, skipEnvConfigGate: true }
      );
      assert.equal(r.verification.outcome, "mismatched");
      assert.equal(r.verification.settlement, "not_authorized");
    }

    // 4. Modified protected file
    {
      const mf = new MockFiberClient();
      const gh = new MockGitHubProvider();
      gh.filesByRef.set(`${gh.headSha}:tests/acceptance/spec.ts`, {
        status: "ok",
        sha256: sha256Hex("baseline"),
      });
      gh.filesByRef.set(
        `${gh.pr.merge_commit_sha}:tests/acceptance/spec.ts`,
        { status: "ok", sha256: sha256Hex("tampered") }
      );
      const b = await setupFundedClaimedBounty(mf, gh);
      const r = await verifyLiveBountyContribution(
        b.id,
        { trustedWebhook: true, prNumberOverride: 158 },
        { fiberClient: mf, githubProvider: gh, skipEnvConfigGate: true }
      );
      assert.equal(r.verification.outcome, "mismatched");
      assert.equal(r.verification.settlement, "not_authorized");
    }

    // 5. Missing baseline snapshot digest (must fail, not stay in_progress)
    {
      const mf = new MockFiberClient();
      const gh = new MockGitHubProvider();
      const b = await setupFundedClaimedBounty(mf, gh);
      const r = await verifyLiveBountyContribution(
        b.id,
        { trustedWebhook: true, prNumberOverride: 158 },
        { fiberClient: mf, githubProvider: gh, skipEnvConfigGate: true }
      );
      assert.notEqual(r.verification.outcome, "in_progress");
      assert.equal(r.verification.settlement, "not_authorized");
    }

    // 6. Wrong target branch
    {
      const mf = new MockFiberClient();
      const gh = new MockGitHubProvider();
      gh.pr.base.ref = "develop";
      const b = await setupFundedClaimedBounty(mf, gh, []);
      const r = await verifyLiveBountyContribution(
        b.id,
        { trustedWebhook: true, prNumberOverride: 158 },
        { fiberClient: mf, githubProvider: gh, skipEnvConfigGate: true }
      );
      assert.equal(r.verification.outcome, "failed");
      assert.equal(r.verification.settlement, "not_authorized");
    }

    // 7. Wrong / unlinked issue
    {
      const mf = new MockFiberClient();
      const gh = new MockGitHubProvider();
      gh.pr.title = "Unrelated refactor";
      gh.pr.body = "Touches #999 only";
      const b = await setupFundedClaimedBounty(mf, gh, []);
      const r = await verifyLiveBountyContribution(
        b.id,
        { trustedWebhook: true, prNumberOverride: 158 },
        { fiberClient: mf, githubProvider: gh, skipEnvConfigGate: true }
      );
      assert.equal(r.verification.outcome, "failed");
      assert.equal(r.verification.settlement, "not_authorized");
    }
  });

  it("records failed payout cleanly and permits retry without duplicate payment", async () => {
    const mockFiber = new MockFiberClient();
    const mockGh = new MockGitHubProvider();
    const bounty = await setupFundedClaimedBounty(mockFiber, mockGh, []);

    await verifyLiveBountyContribution(
      bounty.id,
      { trustedWebhook: true, prNumberOverride: 158 },
      { fiberClient: mockFiber, githubProvider: mockGh, skipEnvConfigGate: true }
    );

    await submitContributorPayoutInvoice(
      bounty.id,
      CONTRIBUTOR.id,
      "fibt1retrypayout000000000000000000000000000000000"
    );

    mockFiber.failNextSendPayment = true;
    await assert.rejects(() =>
      executeContributorPayout(bounty.id, MAINTAINER.id, {
        fiberClient: mockFiber,
        skipEnvConfigGate: true,
      })
    );

    const failedPayout = getContributorPayout(bounty.id)!;
    assert.equal(failedPayout.status, "failed");

    const retried = await executeContributorPayout(bounty.id, MAINTAINER.id, {
      fiberClient: mockFiber,
      skipEnvConfigGate: true,
    });
    assert.equal(retried.status, "paid");
  });
});
