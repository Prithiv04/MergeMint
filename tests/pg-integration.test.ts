import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  claimPgBounty,
  ensurePgSchema,
  getPgBountyById,
  insertPgBountyWithOptionalInvoice,
  listPgActivityEvents,
  listPgBounties,
  listPgReceipts,
  listPgVerifications,
  logPgActivityEvent,
  recordPgWebhookDelivery,
  upsertPgUser,
} from "@/lib/server/pg";
import { neon } from "@neondatabase/serverless";

function loadTestDatabaseUrl(): string | null {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return null;
  const match = fs
    .readFileSync(envPath, "utf8")
    .match(/^TEST_DATABASE_URL=(.+)$/m);
  return match ? match[1].trim().replace(/^["']|["']$/g, "") : null;
}

const testDbUrl = loadTestDatabaseUrl();

test(
  "Neon PostgreSQL schema, webhook idempotency, user upsert, and list queries",
  { skip: !testDbUrl },
  async () => {
    const prev = process.env.DATABASE_URL;
    process.env.DATABASE_URL = testDbUrl!;
    try {
      await ensurePgSchema();

      const deliveryId = `pg-test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const first = await recordPgWebhookDelivery(deliveryId, "ping");
      const second = await recordPgWebhookDelivery(deliveryId, "ping");
      assert.equal(first, true);
      assert.equal(second, false);

      await upsertPgUser({
        id: "usr-pg-test-1",
        name: "PG Test User",
        handle: "pgtest",
        role: "Maintainer",
        initials: "PT",
      });

      const actId = `act-pg-${Date.now()}`;
      await logPgActivityEvent({
        id: actId,
        timestamp: new Date().toISOString(),
        category: "github",
        title: "PG Integration Test",
        detail: "Verified Neon PostgreSQL write and read.",
        statusLabel: "ok",
      });

      const [bounties, verifications, receipts, activity] = await Promise.all([
        listPgBounties(),
        listPgVerifications(),
        listPgReceipts(),
        listPgActivityEvents(),
      ]);

      assert.ok(Array.isArray(bounties));
      assert.ok(Array.isArray(verifications));
      assert.ok(Array.isArray(receipts));
      assert.ok(activity.some((a) => a.id === actId));

      // Concurrent claim test against real Neon PostgreSQL
      const sql = neon(testDbUrl!);
      const testBountyId = `bty-pg-conc-${Date.now()}`;
      const now = new Date().toISOString();
      await sql`
        INSERT INTO bounties (
          id, repo, issue_number, issue_title, issue_url, issue_body,
          amount_shannons, display_ckb, deadline, status,
          maintainer_json, contributor_json, acceptance_json, pull_request_json,
          timeline_json, terminal_confirmed, idempotency_key, created_at, updated_at
        ) VALUES (
          ${testBountyId}, 'Prithiv04/MergeMint', 999, 'Concurrent Claim Test', null, 'Test',
          '100000000', '1', '2027-01-18', 'funded',
          ${JSON.stringify({ id: "usr-m", name: "M", handle: "m", role: "Maintainer", initials: "M" })},
          null,
          ${JSON.stringify({ requireMerge: true, baseBranch: "main", requiredChecks: [], protectedPaths: [], snapshotNote: "", maintainerNotes: "" })},
          null,
          ${JSON.stringify({ reached: ["created", "funded"], current: "funded" })},
          0, ${testBountyId}, ${now}, ${now}
        )
      `;
      const timeline = { reached: ["created", "funded", "claimed"] as ("created" | "funded" | "claimed")[], current: "claimed" as const, terminal: null, terminalNote: null };
      const [c1, c2] = await Promise.all([
        claimPgBounty(testBountyId, { id: "usr-c1", name: "C1", handle: "c1", role: "Contributor", initials: "C1" }, timeline, now),
        claimPgBounty(testBountyId, { id: "usr-c2", name: "C2", handle: "c2", role: "Contributor", initials: "C2" }, timeline, now),
      ]);
      assert.equal([c1, c2].filter(Boolean).length, 1);
      await sql`DELETE FROM bounties WHERE id = ${testBountyId}`;

      // Bounty creation + idempotency test against real Neon PostgreSQL
      const createId = `bty-pg-create-${Date.now()}`;
      const idemKey = `idem-pg-${Date.now()}`;
      const created = await insertPgBountyWithOptionalInvoice({
        idempotencyKey: idemKey,
        bounty: {
          id: createId,
          source: "live",
          localDraft: false,
          repo: "Prithiv04/MergeMint",
          issueNumber: 888,
          issueTitle: "PG Create Test",
          issueUrl: null,
          issueBody: "Test body",
          rewardCents: 0,
          amountShannons: "100000000",
          displayCkb: "1",
          currency: "CKB",
          deadline: "2027-01-18",
          status: "awaiting_funding",
          maintainer: { id: "usr-m", name: "M", handle: "m", role: "Maintainer", initials: "M" },
          contributor: null,
          createdAt: now,
          updatedAt: now,
          acceptance: { requireMerge: true, baseBranch: "main", requiredChecks: [], protectedPaths: [], snapshotNote: "", maintainerNotes: "" },
          pullRequest: null,
          invoice: null,
          verificationId: null,
          receiptId: null,
          timeline: { reached: ["created"], current: "created", terminal: null, terminalNote: null },
          terminalConfirmed: false,
        },
      });
      assert.equal(created.id, createId);
      const fetched = await getPgBountyById(createId);
      assert.equal(fetched?.repo, "Prithiv04/MergeMint");
      const dup = await insertPgBountyWithOptionalInvoice({ idempotencyKey: idemKey, bounty: { ...created, id: `${createId}-dup` } });
      assert.equal(dup.id, createId);

      // Verify idempotent hold invoice attachment on Neon
      const { randomBytes } = await import("node:crypto");
      const { insertPgHoldInvoice } = await import("@/lib/server/pg");
      const invId = `inv-pg-test-${Date.now()}`;
      await insertPgHoldInvoice({
        id: invId,
        bountyId: createId,
        paymentHash: `0x${randomBytes(32).toString("hex")}`,
        encryptedPreimage: "enc:test",
        amountShannons: "1000000000",
        displayCkb: "10",
        invoiceString: "fibt1000test",
        rpcStatus: "Open",
        fixtureState: "awaiting_funding",
        network: "testnet",
        note: "Test hold invoice",
        createdAt: now,
        expiresAt: "2027-01-01T00:00:00.000Z",
      });
      await insertPgHoldInvoice({
        id: `${invId}-dup`,
        bountyId: createId,
        paymentHash: `0x${"cd".repeat(32)}`,
        encryptedPreimage: "enc:test2",
        amountShannons: "1000000000",
        displayCkb: "10",
        invoiceString: "fibt1000test2",
        rpcStatus: "Open",
        fixtureState: "awaiting_funding",
        network: "testnet",
        note: "Duplicate hold invoice",
        createdAt: now,
        expiresAt: "2027-01-01T00:00:00.000Z",
      });
      const withInvoice = await getPgBountyById(createId);
      assert.equal(withInvoice?.invoice?.id, invId);

      await sql`DELETE FROM hold_invoices WHERE bounty_id = ${createId}`;
      await sql`DELETE FROM bounties WHERE id = ${createId}`;
    } finally {
      if (prev === undefined) {
        delete process.env.DATABASE_URL;
      } else {
        process.env.DATABASE_URL = prev;
      }
    }
  }
);
