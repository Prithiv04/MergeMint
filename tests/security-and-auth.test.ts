import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  decryptPreimage,
  encryptPreimage,
  generatePreimageAndHash,
  signSessionToken,
  verifyGitHubWebhookSignature,
  verifySessionToken,
} from "@/lib/server/crypto";
import { closeDbForTests, getDb, getLiveBountyById } from "@/lib/server/db";
import { assertLiveSecuritySecrets } from "@/lib/server/env";
import {
  cancelLiveBountyInvoice,
  claimLiveBounty,
  createLiveBounty,
  ServiceError,
  syncLiveInvoice,
  verifyLiveBountyContribution,
} from "@/lib/server/bounty-service";
import { MockFiberClient } from "@/lib/server/fiber-mock";
import {
  assertBountyTransition,
  assertValidDeadline,
  assertValidId,
  assertValidRepo,
} from "@/lib/server/validation";
import type { Person } from "@/lib/types";
import crypto from "crypto";

const MAINTAINER: Person = {
  id: "usr-gh-1",
  name: "Alice Maintainer",
  handle: "alice",
  role: "Maintainer",
  initials: "AM",
};

const CONTRIBUTOR_A: Person = {
  id: "usr-gh-2",
  name: "Bob Dev",
  handle: "bob",
  role: "Contributor",
  initials: "BD",
};

const CONTRIBUTOR_B: Person = {
  id: "usr-gh-3",
  name: "Carol Dev",
  handle: "carol",
  role: "Contributor",
  initials: "CD",
};

let tempDir = "";

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mergemint-sec-"));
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

describe("Security, encryption, validation, and authorization", () => {
  it("enforces secret length validation and rejects tampered/expired sessions", () => {
    assert.doesNotThrow(() => assertLiveSecuritySecrets());

    const prev = process.env.SESSION_SECRET;
    process.env.SESSION_SECRET = "too-short";
    assert.throws(() => assertLiveSecuritySecrets());
    process.env.SESSION_SECRET = prev;

    const token = signSessionToken({
      userId: "usr-gh-1",
      handle: "alice",
      name: "Alice",
      avatarUrl: null,
      exp: Date.now() + 60_000,
    });
    assert.equal(verifySessionToken(token)?.userId, "usr-gh-1");
    assert.equal(verifySessionToken(token + "x"), null);

    const expired = signSessionToken({
      userId: "usr-gh-1",
      handle: "alice",
      name: "Alice",
      avatarUrl: null,
      exp: Date.now() - 1000,
    });
    assert.equal(verifySessionToken(expired), null);
  });

  it("encrypts preimage server-side and never leaks encrypted_preimage in public queries", async () => {
    const { preimageHex, paymentHashHex } = generatePreimageAndHash();
    const cipher = encryptPreimage(preimageHex);
    assert.notEqual(cipher, preimageHex);
    assert.equal(decryptPreimage(cipher), preimageHex);

    const mockFiber = new MockFiberClient();
    const bounty = await createLiveBounty(
      {
        repo: "acme/payments",
        issueNumber: 42,
        issueTitle: "Test preimage custody",
        issueBody: "Ensure preimage stays hidden.",
        amountCkb: "10",
        deadline: new Date(Date.now() + 86_400_000).toISOString(),
        requireMerge: true,
        requiredChecks: ["ci/unit"],
        protectedPaths: [],
        snapshotNote: "",
        maintainerNotes: "",
        mode: "awaiting_funding",
        maintainer: MAINTAINER,
      },
      { fiberClient: mockFiber, skipEnvConfigGate: true }
    );

    const serialized = JSON.stringify(bounty);
    assert.equal(serialized.includes("encrypted_preimage"), false);
    assert.equal(serialized.includes("encryptedPreimage"), false);
    assert.notEqual(paymentHashHex.length, 0);
  });

  it("prevents unauthorized access, ownership violations, and simultaneous claims", async () => {
    const mockFiber = new MockFiberClient();
    const bounty = await createLiveBounty(
      {
        repo: "acme/payments",
        issueNumber: 55,
        issueTitle: "Atomic claim & ownership test",
        issueBody: "Test body",
        amountCkb: "5",
        deadline: new Date(Date.now() + 86_400_000).toISOString(),
        requireMerge: true,
        requiredChecks: ["ci/unit"],
        protectedPaths: [],
        snapshotNote: "",
        maintainerNotes: "",
        mode: "awaiting_funding",
        maintainer: MAINTAINER,
      },
      { fiberClient: mockFiber, skipEnvConfigGate: true }
    );

    // Simulate incoming hold payment and sync
    mockFiber.simulateIncomingHoldPayment(bounty.invoice!.paymentHash);
    const funded = await syncLiveInvoice(bounty.id, MAINTAINER.id, {
      fiberClient: mockFiber,
      skipEnvConfigGate: true,
    });
    assert.equal(funded.status, "funded");

    // Maintainer cannot self-claim
    await assert.rejects(
      () => claimLiveBounty(bounty.id, MAINTAINER),
      (err: unknown) => err instanceof ServiceError && err.status === 403
    );

    // Contributor A claims atomically; Contributor B is rejected with 409
    const [resA, resB] = await Promise.allSettled([
      claimLiveBounty(bounty.id, CONTRIBUTOR_A),
      claimLiveBounty(bounty.id, CONTRIBUTOR_B),
    ]);
    const fulfilled = [resA, resB].filter((r) => r.status === "fulfilled");
    const rejected = [resA, resB].filter((r) => r.status === "rejected");
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);

    const saved = getLiveBountyById(bounty.id)!;
    assert.equal(saved.status, "claimed");

    // Unrelated Contributor B cannot cancel, sync, or verify
    await assert.rejects(
      () =>
        cancelLiveBountyInvoice(bounty.id, CONTRIBUTOR_B.id, {
          fiberClient: mockFiber,
          skipEnvConfigGate: true,
        }),
      (err: unknown) => err instanceof ServiceError && err.status === 403
    );
    await assert.rejects(
      () =>
        syncLiveInvoice(bounty.id, CONTRIBUTOR_B.id, {
          fiberClient: mockFiber,
          skipEnvConfigGate: true,
        }),
      (err: unknown) => err instanceof ServiceError && err.status === 403
    );
    await assert.rejects(
      () =>
        verifyLiveBountyContribution(
          bounty.id,
          { actorUserId: CONTRIBUTOR_B.id, prNumberOverride: 10 },
          { skipEnvConfigGate: true }
        ),
      (err: unknown) => err instanceof ServiceError && err.status === 403
    );

    // Assigned Contributor A cannot cancel maintainer's bounty (403)
    await assert.rejects(
      () =>
        cancelLiveBountyInvoice(bounty.id, CONTRIBUTOR_A.id, {
          fiberClient: mockFiber,
          skipEnvConfigGate: true,
        }),
      (err: unknown) => err instanceof ServiceError && err.status === 403
    );

    // Maintainer CAN cancel
    const cancelled = await cancelLiveBountyInvoice(bounty.id, MAINTAINER.id, {
      fiberClient: mockFiber,
      skipEnvConfigGate: true,
    });
    assert.equal(cancelled.status, "cancelled");
  });

  it("validates IDs, repos, deadlines, state transitions, and webhook HMAC signatures", () => {
    assert.throws(() => assertValidId("../bad"), ServiceError);
    assert.throws(() => assertValidRepo("invalid-repo"), ServiceError);
    assert.throws(
      () => assertValidDeadline("2020-01-01T00:00:00.000Z"),
      ServiceError
    );
    assert.throws(
      () => assertBountyTransition("settled", "cancelled"),
      ServiceError
    );

    const secret = "webhook-secret-value";
    const body = JSON.stringify({ action: "opened" });
    const sig = `sha256=${crypto
      .createHmac("sha256", secret)
      .update(body)
      .digest("hex")}`;
    assert.equal(verifyGitHubWebhookSignature(body, sig, secret), true);
    assert.equal(
      verifyGitHubWebhookSignature(body, "sha256=deadbeef", secret),
      false
    );
  });
});
