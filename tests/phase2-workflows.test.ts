import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  createLiveBounty,
  claimLiveBounty,
  executeContributorPayout,
  ServiceError,
  submitContributorPayoutInvoice,
  syncLiveInvoice,
  verifyLiveBountyContribution,
} from "@/lib/server/bounty-service";
import { closeDbForTests, getDb, getLiveBountyById, listPaymentEvents } from "@/lib/server/db";
import { MockFiberClient } from "@/lib/server/fiber-mock";
import {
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
        title: "Fix issue #12",
        body: "Closes #12",
        state: "closed",
        merged: true,
        merge_commit_sha: "merge111",
        html_url: "https://github.com/acme/repo/pull/12",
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
  process.env.MERGEMINT_DB_PATH = path.join(tmpDir, "test.sqlite");
  process.env.SESSION_SECRET = "s".repeat(48);
  process.env.PREIMAGE_ENCRYPTION_KEY = "k".repeat(48);
  process.env.CRON_SECRET = "c".repeat(48);
  delete process.env.FIBER_RPC_URL;
  delete process.env.GITHUB_CLIENT_ID;
  delete process.env.GITHUB_CLIENT_SECRET;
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

    await submitContributorPayoutInvoice(
      bounty.id,
      CONTRIBUTOR.id,
      "fibt1contributor0000000000000000000000000000000000"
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
