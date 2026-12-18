import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  ensurePgSchema,
  listPgActivityEvents,
  listPgBounties,
  listPgReceipts,
  listPgVerifications,
  logPgActivityEvent,
  recordPgWebhookDelivery,
  upsertPgUser,
} from "@/lib/server/pg";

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
    } finally {
      if (prev === undefined) {
        delete process.env.DATABASE_URL;
      } else {
        process.env.DATABASE_URL = prev;
      }
    }
  }
);
