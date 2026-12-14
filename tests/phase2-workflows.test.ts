import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  createLiveBounty,
  createLiveBountyWithFiberStatus,
  claimLiveBounty,
  executeContributorPayout,
  generateHoldInvoiceForBounty,
  ServiceError,
  submitContributorPayoutInvoice,
  syncLiveInvoice,
  verifyLiveBountyContribution,
} from "@/lib/server/bounty-service";
import { closeDbForTests, getDb, getLiveBountyById, listLiveBounties, listPaymentEvents } from "@/lib/server/db";
import { MockFiberClient } from "@/lib/server/fiber-mock";
import {
  assertParsedInvoiceMatchesBounty,
  assertValidFiberNodeNetwork,
  CKB_MAINNET_CHAIN_HASH,
  CKB_TESTNET_CHAIN_HASH,
  fiberRpc,
  FiberRpcError,
} from "@/lib/server/fiber-rpc";
import { cancelLiveBountyInvoice } from "@/lib/server/bounty-service";
import {
  assertUserCanMaintainRepo,
  buildGitHubOAuthUrl,
  fetchAccessibleRepos,
  fetchOpenIssuesForRepo,
  GitHubIntegrationError,
  type GitHubVerificationProvider,
} from "@/lib/server/github";
import {
  reconcilePendingBountiesAndInvoices,
  verifyCronAuthorizationHeader,
} from "@/lib/server/reconcile";
import { decryptWithSecret, encryptWithSecret, sha256Hex } from "@/lib/server/crypto";
import type { Person } from "@/lib/types";

const MAINTAINER: Person = {
  id: "usr-gh-p2-1",
  name: "Elena",
  handle: "evance",
  role: "Maintainer",
  initials: "EV",
};

const CONTRIBUTOR: Person = {
  id: "usr-gh-p2-2",
  name: "Sara",
  handle: "sokafor",
  role: "Contributor",
  initials: "SO",
};

function makeStaticGitHubProvider(): GitHubVerificationProvider {
  const baseline = sha256Hex("ok");
  return {
    async getBranchHeadSha() {
      return "base000";
    },
    async getPullRequest(_repo, prNumber) {
      return {
        number: prNumber,
        title: `Fix issue #${prNumber}`,
        body: `Closes #${prNumber}`,
        state: "closed",
        merged: true,
        merge_commit_sha: "merge111",
        html_url: `https://github.com/acme/repo/pull/${prNumber}`,
        user: { login: "sokafor", id: 2 },
        base: { ref: "main", sha: "base000" },
        head: { ref: "fix", sha: "head222" },
      };
    },
    async getCheckRunsForCommit() {
      return [{ id: 1, name: "ci/unit", status: "completed", conclusion: "success" }];
    },
    async getCommitStatuses() {
      return [];
    },
    async getFileSha256AtRef(_repo, filePath, ref) {
      if (filePath === "spec.ts" && (ref === "base000" || ref === "merge111")) {
        return { status: "ok", sha256: baseline };
      }
      return { status: "missing" };
    },
  };
}

let tmpDir: string;
const originalFetch = globalThis.fetch;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mergemint-phase2-"));
  process.env.DATABASE_PATH = path.join(tmpDir, "test.sqlite");
  process.env.SESSION_SECRET = "s".repeat(48);
  process.env.PREIMAGE_ENCRYPTION_KEY = "k".repeat(48);
  process.env.CRON_SECRET = "c".repeat(48);
  delete process.env.FIBER_RPC_URL;
  delete process.env.GITHUB_CLIENT_ID;
  delete process.env.GITHUB_CLIENT_SECRET;
  closeDbForTests();
  getDb();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  closeDbForTests();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("GitHub repository & issue picker workflows", () => {
  it("lists accessible repos and filters PRs out of open issues", async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/user/repos")) {
        return new Response(
          JSON.stringify([
            {
              name: "mergemint",
              full_name: "acme/mergemint",
              html_url: "https://github.com/acme/mergemint",
              default_branch: "main",
              private: false,
              owner: { login: "acme" },
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url.includes("/repos/acme/mergemint/issues")) {
        return new Response(
          JSON.stringify([
            {
              number: 12,
              title: "Implement hold invoice sync",
              body: "Details",
              html_url: "https://github.com/acme/mergemint/issues/12",
              state: "open",
              labels: [{ name: "fiber", color: "20B985" }],
            },
            {
              number: 13,
              title: "PR returned by /issues endpoint",
              body: "",
              html_url: "https://github.com/acme/mergemint/pull/13",
              state: "open",
              labels: [],
              pull_request: { url: "https://api.github.com/..." },
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response("Not found", { status: 404 });
    }) as typeof fetch;

    const repos = await fetchAccessibleRepos("gho_test_token");
    assert.equal(repos.length, 1);
    assert.equal(repos[0].fullName, "acme/mergemint");
    assert.equal(repos[0].owner, "acme");
    assert.equal(repos[0].defaultBranch, "main");

    const issues = await fetchOpenIssuesForRepo("gho_test_token", "acme/mergemint");
    assert.equal(issues.length, 1);
    assert.equal(issues[0].number, 12);
    assert.deepEqual(issues[0].labels, [{ name: "fiber", color: "20B985" }]);

    await assert.rejects(
      () => fetchOpenIssuesForRepo("gho_test_token", "not-a-valid-repo"),
      (err: unknown) => err instanceof GitHubIntegrationError && err.code === "INVALID_REPO"
    );
  });

  it("encrypts and decrypts GitHub user token payloads with SESSION_SECRET", () => {
    const encrypted = encryptWithSecret("gho_secret_token_123", process.env.SESSION_SECRET!);
    assert.ok(!encrypted.includes("gho_secret_token_123"));
    const decrypted = decryptWithSecret(encrypted, process.env.SESSION_SECRET!);
    assert.equal(decrypted, "gho_secret_token_123");
  });

  it("builds GitHub OAuth URL with repo scope and rejects unconfigured credentials", () => {
    delete process.env.GITHUB_CLIENT_ID;
    assert.throws(
      () => buildGitHubOAuthUrl("state123"),
      (err: unknown) => err instanceof GitHubIntegrationError && err.code === "NOT_CONFIGURED"
    );

    process.env.GITHUB_CLIENT_ID = "Iv1.testclientid";
    const url = new URL(buildGitHubOAuthUrl("state123"));
    assert.equal(url.origin, "https://github.com");
    assert.equal(url.searchParams.get("client_id"), "Iv1.testclientid");
    assert.equal(url.searchParams.get("state"), "state123");
    const scopes = (url.searchParams.get("scope") ?? "").split(/\s+/);
    assert.ok(scopes.includes("repo"));
  });

  it("enforces repository maintainer/push permission before bounty creation", async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/repos/acme/readonly")) {
        return new Response(
          JSON.stringify({
            full_name: "acme/readonly",
            default_branch: "main",
            html_url: "https://github.com/acme/readonly",
            permissions: { admin: false, maintain: false, push: false, pull: true },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url.endsWith("/repos/acme/owned")) {
        return new Response(
          JSON.stringify({
            full_name: "acme/owned",
            default_branch: "main",
            html_url: "https://github.com/acme/owned",
            permissions: { admin: false, maintain: true, push: true, pull: true },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response("Not Found", { status: 404 });
    }) as typeof fetch;

    await assert.rejects(
      () => assertUserCanMaintainRepo("gho_test", "acme/readonly"),
      (err: unknown) => err instanceof GitHubIntegrationError && err.code === "FORBIDDEN"
    );

    await assert.rejects(
      () => assertUserCanMaintainRepo("gho_test", "acme/missing"),
      (err: unknown) => err instanceof GitHubIntegrationError && err.code === "FORBIDDEN"
    );

    const repoAccess = await assertUserCanMaintainRepo("gho_test", "acme/owned");
    assert.equal(repoAccess.fullName, "acme/owned");
    assert.equal(repoAccess.defaultBranch, "main");
  });

  it("persists bounties idempotently without fabricating Fiber invoices when FIBER_RPC_URL is missing", async () => {
    const future = new Date(Date.now() + 86400_000).toISOString();
    delete process.env.FIBER_RPC_URL;

    // 1. Fiber unconfigured: preserves bounty safely in SQLite without fake invoice
    const res1 = await createLiveBountyWithFiberStatus({
      repo: "acme/owned",
      issueNumber: 77,
      issueTitle: "Create real bounty with Fiber unconfigured",
      issueUrl: "https://github.com/acme/owned/issues/77",
      issueBody: "Must persist safely",
      amountCkb: "12.5",
      deadline: future,
      requireMerge: true,
      baseBranch: "main",
      requiredChecks: ["ci/unit"],
      protectedPaths: [],
      snapshotNote: "Pin",
      maintainerNotes: "",
      mode: "awaiting_funding",
      maintainer: MAINTAINER,
      idempotencyKey: "req_unique_001",
    });

    assert.equal(res1.bounty.status, "awaiting_funding");
    assert.equal(res1.bounty.amountShannons, "1250000000");
    assert.equal(res1.bounty.invoice, null);
    assert.equal(res1.fiber.configured, false);
    assert.equal(res1.fiber.invoiceCreated, false);
    assert.equal(res1.fiber.code, "FIBER_NOT_CONFIGURED");
    assert.equal(listPaymentEvents(res1.bounty.id).length, 0);

    // 2. Duplicate submission with same idempotencyKey returns existing bounty without duplicating
    const res2 = await createLiveBountyWithFiberStatus({
      repo: "acme/owned",
      issueNumber: 77,
      issueTitle: "Create real bounty with Fiber unconfigured",
      issueBody: "Must persist safely",
      amountCkb: "12.5",
      deadline: future,
      requireMerge: true,
      baseBranch: "main",
      requiredChecks: ["ci/unit"],
      protectedPaths: [],
      snapshotNote: "Pin",
      maintainerNotes: "",
      mode: "awaiting_funding",
      maintainer: MAINTAINER,
      idempotencyKey: "req_unique_001",
    });
    assert.equal(res2.bounty.id, res1.bounty.id);
    assert.equal(listLiveBounties().length, 1);

    // 3. Failed Fiber invoice creation preserves recoverable state, then retry generates invoice once
    const failingFiber = new MockFiberClient();
    failingFiber.createHoldInvoice = async () => {
      throw new Error("Simulated node timeout");
    };
    const resFail = await createLiveBountyWithFiberStatus(
      {
        repo: "acme/owned",
        issueNumber: 78,
        issueTitle: "Recoverable Fiber invoice failure",
        issueBody: "Body",
        amountCkb: "3",
        deadline: future,
        requireMerge: true,
        requiredChecks: ["ci/unit"],
        protectedPaths: [],
        snapshotNote: "",
        maintainerNotes: "",
        mode: "awaiting_funding",
        maintainer: MAINTAINER,
        idempotencyKey: "req_unique_002",
      },
      { fiberClient: failingFiber, skipEnvConfigGate: true }
    );
    assert.equal(resFail.bounty.status, "awaiting_funding");
    assert.equal(resFail.bounty.invoice, null);
    assert.equal(resFail.fiber.invoiceCreated, false);

    const mockFiber = new MockFiberClient();
    const recovered1 = await generateHoldInvoiceForBounty(
      resFail.bounty.id,
      MAINTAINER.id,
      { fiberClient: mockFiber, skipEnvConfigGate: true }
    );
    assert.ok(recovered1.invoice);
    assert.equal(recovered1.invoice!.fundingConfirmed, false);

    const recovered2 = await generateHoldInvoiceForBounty(
      resFail.bounty.id,
      MAINTAINER.id,
      { fiberClient: mockFiber, skipEnvConfigGate: true }
    );
    assert.equal(recovered2.invoice!.id, recovered1.invoice!.id);
  });
});

describe("Contributor payout authorization and separation", () => {
  it("requires maintainer initiation after verification & settled hold invoice", async () => {
    const mockFiber = new MockFiberClient();
    const gh = makeStaticGitHubProvider();
    const future = new Date(Date.now() + 86400_000).toISOString();

    const bounty = await createLiveBounty(
      {
        repo: "acme/mergemint",
        issueNumber: 12,
        issueTitle: "Payout auth test",
        issueBody: "Details",
        amountCkb: "5",
        deadline: future,
        requireMerge: true,
        requiredChecks: ["ci/unit"],
        protectedPaths: ["spec.ts"],
        snapshotNote: "Pin",
        maintainerNotes: "None",
        mode: "awaiting_funding",
        maintainer: MAINTAINER,
      },
      { fiberClient: mockFiber, githubProvider: gh, skipEnvConfigGate: true }
    );

    mockFiber.simulateIncomingHoldPayment(bounty.invoice!.paymentHash);
    await syncLiveInvoice(bounty.id, MAINTAINER.id, {
      fiberClient: mockFiber,
      skipEnvConfigGate: true,
    });
    await claimLiveBounty(bounty.id, CONTRIBUTOR);

    mockFiber.registerMockPayoutInvoiceAmount(
      "fibt1contributor0000000000000000000000000000000000",
      "500000000"
    );
    await submitContributorPayoutInvoice(
      bounty.id,
      CONTRIBUTOR.id,
      "fibt1contributor0000000000000000000000000000000000",
      { fiberClient: mockFiber, skipEnvConfigGate: true }
    );

    // Maintainer cannot initiate payout before verification + hold settlement
    await assert.rejects(
      () =>
        executeContributorPayout(bounty.id, MAINTAINER.id, {
          fiberClient: mockFiber,
          skipEnvConfigGate: true,
        }),
      (err: unknown) => err instanceof ServiceError && err.status === 409
    );

    await verifyLiveBountyContribution(
      bounty.id,
      { trustedWebhook: true, prNumberOverride: 12 },
      { fiberClient: mockFiber, githubProvider: gh, skipEnvConfigGate: true }
    );

    // Contributor cannot initiate payout themselves
    await assert.rejects(
      () =>
        executeContributorPayout(bounty.id, CONTRIBUTOR.id, {
          fiberClient: mockFiber,
          skipEnvConfigGate: true,
        }),
      (err: unknown) => err instanceof ServiceError && err.status === 403
    );

    // Maintainer initiates payout cleanly
    const payout = await executeContributorPayout(bounty.id, MAINTAINER.id, {
      fiberClient: mockFiber,
      skipEnvConfigGate: true,
    });
    assert.equal(payout.status, "paid");
    assert.equal(payout.amountShannons, "500000000");

    // Repeated initiation returns existing paid record without paying twice
    const repeat = await executeContributorPayout(bounty.id, MAINTAINER.id, {
      fiberClient: mockFiber,
      skipEnvConfigGate: true,
    });
    assert.equal(repeat.paymentHash, payout.paymentHash);
    const outboundEvents = (listPaymentEvents(bounty.id) as Array<{
      direction: string;
      event_type: string;
    }>).filter((e) => e.direction === "outbound_payout" && e.event_type === "payout_succeeded");
    assert.equal(outboundEvents.length, 1);
  });
});

describe("Background reconciliation and CRON_SECRET security", () => {
  it("enforces CRON_SECRET configuration and Bearer token authentication", () => {
    delete process.env.CRON_SECRET;
    const unconf = verifyCronAuthorizationHeader(null);
    assert.equal(unconf.ok, false);
    if (!unconf.ok) {
      assert.equal(unconf.status, 503);
    }

    process.env.CRON_SECRET = "c".repeat(48);
    const missingAuth = verifyCronAuthorizationHeader(null);
    assert.equal(missingAuth.ok, false);
    if (!missingAuth.ok) {
      assert.equal(missingAuth.status, 401);
    }

    const wrongAuth = verifyCronAuthorizationHeader("Bearer wrong-token");
    assert.equal(wrongAuth.ok, false);
    if (!wrongAuth.ok) {
      assert.equal(wrongAuth.status, 401);
    }

    const ok = verifyCronAuthorizationHeader(`Bearer ${"c".repeat(48)}`);
    assert.equal(ok.ok, true);
  });

  it("syncs Fiber invoices, expires overdue bounties safely, and blocks concurrent runs", async () => {
    const mockFiber = new MockFiberClient();
    const gh = makeStaticGitHubProvider();
    const future = new Date(Date.now() + 86400_000).toISOString();

    const b1 = await createLiveBounty(
      {
        repo: "acme/mergemint",
        issueNumber: 101,
        issueTitle: "Pending invoice receives payment",
        issueBody: "Details",
        amountCkb: "2",
        deadline: future,
        requireMerge: true,
        requiredChecks: [],
        protectedPaths: [],
        snapshotNote: "Pin",
        maintainerNotes: "None",
        mode: "awaiting_funding",
        maintainer: MAINTAINER,
      },
      { fiberClient: mockFiber, githubProvider: gh, skipEnvConfigGate: true }
    );

    const b2 = await createLiveBounty(
      {
        repo: "acme/mergemint",
        issueNumber: 102,
        issueTitle: "Expired unfunded deadline without Fiber RPC",
        issueBody: "Details",
        amountCkb: "3",
        deadline: future,
        requireMerge: true,
        requiredChecks: [],
        protectedPaths: [],
        snapshotNote: "Pin",
        maintainerNotes: "None",
        mode: "awaiting_funding",
        maintainer: MAINTAINER,
      },
      { fiberClient: mockFiber, githubProvider: gh, skipEnvConfigGate: true }
    );

    // Pay b1 on simulated Fiber node; backdate b2 deadline past now
    mockFiber.simulateIncomingHoldPayment(b1.invoice!.paymentHash);
    getDb()
      .prepare("UPDATE bounties SET deadline = ? WHERE id = ?")
      .run(new Date(Date.now() - 60_000).toISOString(), b2.id);

    // Run reconciliation WITH simulated Fiber first -> b1 becomes funded, b2 cancelled->terminal
    const summary1 = await reconcilePendingBountiesAndInvoices({
      fiberClient: mockFiber,
    });
    assert.equal(summary1.invoicesUpdated, 2);
    assert.equal(getLiveBountyById(b1.id)!.status, "funded");
    assert.equal(getLiveBountyById(b2.id)!.status, "cancelled");

    // Re-running is idempotent and does not record duplicate invoice_synced events
    const eventsBefore = listPaymentEvents(b1.id).length;
    const summary2 = await reconcilePendingBountiesAndInvoices({
      fiberClient: mockFiber,
    });
    assert.equal(summary2.invoicesUpdated, 0);
    assert.equal(listPaymentEvents(b1.id).length, eventsBefore);

    // Test concurrency lock protection (409 RECONCILE_IN_PROGRESS)
    const slowFiber = new MockFiberClient();
    const origGetInvoice = slowFiber.getInvoice.bind(slowFiber);
    let releaseSlow!: () => void;
    const gate = new Promise<void>((resolve) => {
      releaseSlow = resolve;
    });
    slowFiber.getInvoice = async (paymentHash: string) => {
      await gate;
      return origGetInvoice(paymentHash);
    };

    const firstRun = reconcilePendingBountiesAndInvoices({ fiberClient: slowFiber });
    await assert.rejects(
      () => reconcilePendingBountiesAndInvoices({ fiberClient: mockFiber }),
      (err: unknown) => err instanceof ServiceError && err.status === 409
    );
    releaseSlow();
    await firstRun;

    // Test unconfigured Fiber RPC deadline expiry without fabricating confirmation
    const b3 = await createLiveBounty(
      {
        repo: "acme/mergemint",
        issueNumber: 103,
        issueTitle: "Unfunded deadline without RPC",
        issueBody: "Details",
        amountCkb: "4",
        deadline: future,
        requireMerge: true,
        requiredChecks: [],
        protectedPaths: [],
        snapshotNote: "Pin",
        maintainerNotes: "None",
        mode: "awaiting_funding",
        maintainer: MAINTAINER,
      },
      { fiberClient: mockFiber, githubProvider: gh, skipEnvConfigGate: true }
    );
    getDb()
      .prepare("UPDATE bounties SET deadline = ? WHERE id = ?")
      .run(new Date(Date.now() - 60_000).toISOString(), b3.id);

    const noRpcSummary = await reconcilePendingBountiesAndInvoices();
    const expiredB3 = getLiveBountyById(b3.id)!;
    assert.equal(noRpcSummary.fiberConfigured, false);
    assert.equal(expiredB3.status, "expired");
    assert.equal(expiredB3.terminalConfirmed, false);
  });
});

describe("Fiber RPC testnet protocol compatibility and crash recovery", () => {
  it("validates official JSON-RPC wire methods, rejects mainnet chain_hash, and strips preimages", async () => {
    process.env.FIBER_RPC_URL = "http://127.0.0.1:18227";
    process.env.FIBER_NETWORK = "testnet";
    const calls: Array<{ method: string; params: unknown[] }> = [];

    globalThis.fetch = (async (_url: RequestInfo | URL, init?: RequestInit) => {
      const payload = JSON.parse(String(init?.body ?? "{}")) as {
        id: number;
        method: string;
        params: unknown[];
      };
      calls.push({ method: payload.method, params: payload.params });

      if (payload.method === "node_info") {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: payload.id,
            result: {
              pubkey: "02realtestnetpubkey0000000000000000000000000000000000000000000000",
              chain_hash: CKB_TESTNET_CHAIN_HASH,
              version: "0.10.1",
            },
          }),
          { status: 200 }
        );
      }

      if (payload.method === "send_payment") {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: payload.id,
            result: {
              payment_hash: "0xabc123",
              payment_preimage: "0xsecretpreimageshouldbestripped",
              status: "Success",
              fee: "0x1",
            },
          }),
          { status: 200 }
        );
      }

      return new Response("RPC unavailable", { status: 503 });
    }) as typeof fetch;

    const info = await fiberRpc.getNodeInfo();
    const verified = assertValidFiberNodeNetwork(info, "testnet");
    assert.equal(verified.chainHash, CKB_TESTNET_CHAIN_HASH);

    assert.throws(
      () =>
        assertValidFiberNodeNetwork(
          { pubkey: "02abc", chain_hash: CKB_MAINNET_CHAIN_HASH },
          "testnet"
        ),
      (err: unknown) => err instanceof FiberRpcError && err.code === "MAINNET_DISALLOWED"
    );

    const payRes = await fiberRpc.sendPayment({
      invoice: "fibt1validpayoutinvoice00000000000000000000000000000",
    });
    assert.equal(payRes.status, "Success");
    assert.equal("payment_preimage" in payRes, false);
    assert.deepEqual(calls.find((c) => c.method === "send_payment")?.params, [
      { invoice: "fibt1validpayoutinvoice00000000000000000000000000000" },
    ]);

    // RPC connection outage surfaces FiberRpcError cleanly
    await assert.rejects(
      () => fiberRpc.getPayment("0xabc123"),
      (err: unknown) => err instanceof FiberRpcError && err.code === "HTTP_ERROR"
    );
  });

  it("rejects mismatched payout invoice amounts, recovers pending settlements & inflight payouts, and blocks cancelling Paid invoices", async () => {
    const mockFiber = new MockFiberClient();
    const gh = makeStaticGitHubProvider();
    const future = new Date(Date.now() + 86400_000).toISOString();

    const bounty = await createLiveBounty(
      {
        repo: "acme/mergemint",
        issueNumber: 55,
        issueTitle: "Recovery & mismatch verification",
        issueBody: "Details",
        amountCkb: "10",
        deadline: future,
        requireMerge: true,
        requiredChecks: ["ci/unit"],
        protectedPaths: ["spec.ts"],
        snapshotNote: "Pin",
        maintainerNotes: "None",
        mode: "awaiting_funding",
        maintainer: MAINTAINER,
      },
      { fiberClient: mockFiber, githubProvider: gh, skipEnvConfigGate: true }
    );

    mockFiber.simulateIncomingHoldPayment(bounty.invoice!.paymentHash);
    await syncLiveInvoice(bounty.id, MAINTAINER.id, {
      fiberClient: mockFiber,
      skipEnvConfigGate: true,
    });
    await claimLiveBounty(bounty.id, CONTRIBUTOR);

    // Mismatched invoice amount must be rejected by parse_invoice validation
    const wrongAmountInvoice = "fibt1wrongamount0000000000000000000000000000000000";
    mockFiber.registerMockPayoutInvoiceAmount(wrongAmountInvoice, "500000000");
    await assert.rejects(
      () =>
        submitContributorPayoutInvoice(bounty.id, CONTRIBUTOR.id, wrongAmountInvoice, {
          fiberClient: mockFiber,
          skipEnvConfigGate: true,
        }),
      (err: unknown) => err instanceof FiberRpcError && err.code === "AMOUNT_MISMATCH"
    );
    assert.throws(
      () =>
        assertParsedInvoiceMatchesBounty(
          {
            invoice: {
              currency: "Fibt",
              amount: "0x1",
              data: {
                timestamp: "1",
                payment_hash: "0x1111",
                attrs: [{ udt_script: {} }],
              },
            },
          },
          "1",
          "testnet"
        ),
      (err: unknown) => err instanceof FiberRpcError && err.code === "UDT_UNSUPPORTED"
    );

    // Simulate temporary settle_invoice outage -> preserves ready_for_settlement cleanly
    mockFiber.failNextSettleInvoice = true;
    await verifyLiveBountyContribution(
      bounty.id,
      { trustedWebhook: true, prNumberOverride: 55 },
      { fiberClient: mockFiber, githubProvider: gh, skipEnvConfigGate: true }
    );
    const pendingSettle = getLiveBountyById(bounty.id)!;
    assert.equal(pendingSettle.status, "ready_for_settlement");
    assert.equal(pendingSettle.invoice!.settlementObserved, false);

    // Background reconcile recovers pending settlement automatically -> Paid/settled
    const rec1 = await reconcilePendingBountiesAndInvoices({ fiberClient: mockFiber });
    assert.equal(rec1.settlementsCompleted, 1);
    const settled = getLiveBountyById(bounty.id)!;
    assert.equal(settled.status, "settled");
    assert.equal(settled.invoice!.rpcStatus, "Paid");

    // Cancelling a Paid invoice is rejected even if local check ran late
    getDb()
      .prepare("UPDATE bounties SET status = 'ready_for_settlement' WHERE id = ?")
      .run(bounty.id);
    getDb()
      .prepare("UPDATE fiber_invoices SET settlement_observed = 0 WHERE bounty_id = ?")
      .run(bounty.id);
    await assert.rejects(
      () =>
        cancelLiveBountyInvoice(bounty.id, MAINTAINER.id, {
          fiberClient: mockFiber,
          skipEnvConfigGate: true,
        }),
      (err: unknown) => err instanceof ServiceError && err.status === 409
    );
    assert.equal(getLiveBountyById(bounty.id)!.status, "settled");

    // Outbound in_flight payout is recovered via get_payment without duplicate send_payment
    const goodInvoice = "fibt1goodamount10ckb0000000000000000000000000000000";
    mockFiber.registerMockPayoutInvoiceAmount(goodInvoice, "1000000000");
    await submitContributorPayoutInvoice(bounty.id, CONTRIBUTOR.id, goodInvoice, {
      fiberClient: mockFiber,
      skipEnvConfigGate: true,
    });

    mockFiber.nextSendPaymentInflight = true;
    const inflightPayout = await executeContributorPayout(bounty.id, MAINTAINER.id, {
      fiberClient: mockFiber,
      skipEnvConfigGate: true,
    });
    assert.equal(inflightPayout.status, "in_flight");
    assert.ok(inflightPayout.paymentHash);

    mockFiber.simulatePaymentCompleted(inflightPayout.paymentHash!, "Success");
    const rec2 = await reconcilePendingBountiesAndInvoices({ fiberClient: mockFiber });
    assert.equal(rec2.payoutsReconciled, 1);

    const idempotentAgain = await executeContributorPayout(bounty.id, MAINTAINER.id, {
      fiberClient: mockFiber,
      skipEnvConfigGate: true,
    });
    assert.equal(idempotentAgain.status, "paid");
    assert.equal(idempotentAgain.paymentHash, inflightPayout.paymentHash);
  });
});
