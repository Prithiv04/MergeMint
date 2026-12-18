import fs from "fs";
import path from "path";
import { DatabaseSync } from "node:sqlite";
import { getServerEnv } from "@/lib/server/env";
import type {
  Acceptance,
  ActivityCategory,
  ActivityEvent,
  Bounty,
  BountyStatus,
  BountyTimeline,
  ContributorPayout,
  FiberInvoice,
  InvoiceFixtureState,
  PayoutStatus,
  Person,
  PullRequest,
  Receipt,
  VerificationRecord,
} from "@/lib/types";

let dbInstance: DatabaseSync | null = null;
let dbPathLoaded: string | null = null;

interface Migration {
  version: number;
  name: string;
  sql: string;
}

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: "base_tables_and_indexes",
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        github_id TEXT UNIQUE,
        handle TEXT NOT NULL,
        name TEXT NOT NULL,
        avatar_url TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS bounties (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL DEFAULT 'live',
        repo TEXT NOT NULL,
        issue_number INTEGER NOT NULL,
        issue_title TEXT NOT NULL,
        issue_url TEXT,
        issue_body TEXT NOT NULL,
        reward_cents INTEGER NOT NULL,
        deadline TEXT NOT NULL,
        status TEXT NOT NULL,
        maintainer_json TEXT NOT NULL,
        contributor_json TEXT,
        acceptance_json TEXT NOT NULL,
        pull_request_json TEXT,
        timeline_json TEXT NOT NULL,
        terminal_confirmed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS fiber_invoices (
        id TEXT PRIMARY KEY,
        bounty_id TEXT NOT NULL UNIQUE REFERENCES bounties(id) ON DELETE CASCADE,
        payment_hash TEXT NOT NULL UNIQUE,
        encrypted_preimage TEXT NOT NULL,
        invoice_string TEXT,
        amount_cents INTEGER NOT NULL,
        currency_note TEXT NOT NULL,
        state TEXT NOT NULL,
        funding_confirmed INTEGER NOT NULL DEFAULT 0,
        settlement_observed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        expires_at TEXT,
        note TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS acceptance_snapshots (
        id TEXT PRIMARY KEY,
        bounty_id TEXT NOT NULL UNIQUE REFERENCES bounties(id) ON DELETE CASCADE,
        base_commit_sha TEXT,
        digests_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS verifications (
        id TEXT PRIMARY KEY,
        bounty_id TEXT NOT NULL REFERENCES bounties(id) ON DELETE CASCADE,
        pr_number INTEGER NOT NULL,
        pr_title TEXT NOT NULL,
        merge_state TEXT NOT NULL,
        merge_commit TEXT,
        required_workflow TEXT NOT NULL,
        checks_json TEXT NOT NULL,
        snapshot_json TEXT NOT NULL,
        outcome TEXT NOT NULL,
        settlement TEXT NOT NULL,
        steps_json TEXT NOT NULL,
        failure_summary TEXT,
        timestamp TEXT
      );

      CREATE TABLE IF NOT EXISTS receipts (
        id TEXT PRIMARY KEY,
        bounty_id TEXT NOT NULL UNIQUE REFERENCES bounties(id) ON DELETE CASCADE,
        verification_id TEXT REFERENCES verifications(id),
        verification_result TEXT NOT NULL,
        payment_state TEXT NOT NULL,
        fiber_reference TEXT,
        outcome TEXT NOT NULL,
        timestamp TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS activity_events (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        title TEXT NOT NULL,
        detail TEXT NOT NULL,
        bounty_id TEXT,
        status_label TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS webhook_deliveries (
        delivery_id TEXT PRIMARY KEY,
        event_name TEXT NOT NULL,
        received_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_bounties_status ON bounties(status);
      CREATE INDEX IF NOT EXISTS idx_bounties_repo_issue ON bounties(repo, issue_number);
      CREATE INDEX IF NOT EXISTS idx_fiber_invoices_payment_hash ON fiber_invoices(payment_hash);
      CREATE INDEX IF NOT EXISTS idx_fiber_invoices_bounty_id ON fiber_invoices(bounty_id);
      CREATE INDEX IF NOT EXISTS idx_verifications_bounty_id ON verifications(bounty_id);
      CREATE INDEX IF NOT EXISTS idx_receipts_bounty_id ON receipts(bounty_id);
      CREATE INDEX IF NOT EXISTS idx_activity_bounty_id ON activity_events(bounty_id);
      CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_received ON webhook_deliveries(received_at);
    `,
  },
  {
    version: 2,
    name: "native_ckb_shannons_and_receipt_versions",
    sql: `
      ALTER TABLE bounties ADD COLUMN amount_shannons TEXT;
      ALTER TABLE bounties ADD COLUMN display_ckb TEXT;
      ALTER TABLE bounties ADD COLUMN currency TEXT NOT NULL DEFAULT 'CKB';
      ALTER TABLE fiber_invoices ADD COLUMN amount_shannons TEXT;
      ALTER TABLE fiber_invoices ADD COLUMN display_ckb TEXT;
      ALTER TABLE fiber_invoices ADD COLUMN network TEXT NOT NULL DEFAULT 'testnet';
      ALTER TABLE fiber_invoices ADD COLUMN rpc_status TEXT;
      ALTER TABLE receipts ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
    `,
  },
  {
    version: 3,
    name: "contributor_payouts_and_immutable_payment_events",
    sql: `
      CREATE TABLE IF NOT EXISTS contributor_payouts (
        id TEXT PRIMARY KEY,
        bounty_id TEXT NOT NULL UNIQUE REFERENCES bounties(id) ON DELETE CASCADE,
        contributor_id TEXT NOT NULL,
        amount_shannons TEXT NOT NULL,
        display_ckb TEXT NOT NULL,
        network TEXT NOT NULL,
        payout_invoice TEXT,
        payment_hash TEXT,
        idempotency_key TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL,
        error_message TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS payment_events (
        id TEXT PRIMARY KEY,
        bounty_id TEXT NOT NULL REFERENCES bounties(id) ON DELETE CASCADE,
        direction TEXT NOT NULL,
        event_type TEXT NOT NULL,
        reference_id TEXT NOT NULL,
        amount_shannons TEXT,
        status TEXT NOT NULL,
        detail TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_payouts_bounty_id ON contributor_payouts(bounty_id);
      CREATE INDEX IF NOT EXISTS idx_payouts_idempotency ON contributor_payouts(idempotency_key);
      CREATE INDEX IF NOT EXISTS idx_payment_events_bounty_id ON payment_events(bounty_id);
    `,
  },
  {
    version: 4,
    name: "bounty_idempotency_key",
    sql: `
      ALTER TABLE bounties ADD COLUMN idempotency_key TEXT;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_bounties_idempotency
        ON bounties(idempotency_key)
        WHERE idempotency_key IS NOT NULL;
    `,
  },
];

function applyMigrations(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const applied = new Set<number>(
    (
      db.prepare("SELECT version FROM schema_migrations").all() as Array<{
        version: number;
      }>
    ).map((r) => r.version)
  );

  for (const m of MIGRATIONS) {
    if (applied.has(m.version)) continue;
    db.exec("BEGIN IMMEDIATE");
    try {
      // Guard ALTER TABLE in v2 in case an existing v1 table already had any column
      if (m.version === 2) {
        const bountyCols = new Set(
          (
            db.prepare("PRAGMA table_info(bounties)").all() as Array<{
              name: string;
            }>
          ).map((c) => c.name)
        );
        if (!bountyCols.has("amount_shannons")) {
          db.exec("ALTER TABLE bounties ADD COLUMN amount_shannons TEXT;");
        }
        if (!bountyCols.has("display_ckb")) {
          db.exec("ALTER TABLE bounties ADD COLUMN display_ckb TEXT;");
        }
        if (!bountyCols.has("currency")) {
          db.exec(
            "ALTER TABLE bounties ADD COLUMN currency TEXT NOT NULL DEFAULT 'CKB';"
          );
        }

        const invCols = new Set(
          (
            db.prepare("PRAGMA table_info(fiber_invoices)").all() as Array<{
              name: string;
            }>
          ).map((c) => c.name)
        );
        if (!invCols.has("amount_shannons")) {
          db.exec("ALTER TABLE fiber_invoices ADD COLUMN amount_shannons TEXT;");
        }
        if (!invCols.has("display_ckb")) {
          db.exec("ALTER TABLE fiber_invoices ADD COLUMN display_ckb TEXT;");
        }
        if (!invCols.has("network")) {
          db.exec(
            "ALTER TABLE fiber_invoices ADD COLUMN network TEXT NOT NULL DEFAULT 'testnet';"
          );
        }
        if (!invCols.has("rpc_status")) {
          db.exec("ALTER TABLE fiber_invoices ADD COLUMN rpc_status TEXT;");
        }

        const rcptCols = new Set(
          (
            db.prepare("PRAGMA table_info(receipts)").all() as Array<{
              name: string;
            }>
          ).map((c) => c.name)
        );
        if (!rcptCols.has("version")) {
          db.exec(
            "ALTER TABLE receipts ADD COLUMN version INTEGER NOT NULL DEFAULT 1;"
          );
        }
      } else if (m.version === 4) {
        const bountyCols = new Set(
          (
            db.prepare("PRAGMA table_info(bounties)").all() as Array<{
              name: string;
            }>
          ).map((c) => c.name)
        );
        if (!bountyCols.has("idempotency_key")) {
          db.exec("ALTER TABLE bounties ADD COLUMN idempotency_key TEXT;");
        }
        db.exec(`
          CREATE UNIQUE INDEX IF NOT EXISTS idx_bounties_idempotency
            ON bounties(idempotency_key)
            WHERE idempotency_key IS NOT NULL;
        `);
      } else {
        db.exec(m.sql);
      }

      db.prepare(
        "INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)"
      ).run(m.version, m.name, new Date().toISOString());
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }
}

export function getDb(): DatabaseSync {
  if (process.env.VERCEL && !process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL must be configured in Vercel production; SQLite fallback is disabled."
    );
  }
  const { databasePath } = getServerEnv();
  if (dbInstance && dbPathLoaded === databasePath) return dbInstance;
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      // ignore close errors on path switch in tests
    }
    dbInstance = null;
  }

  if (databasePath !== ":memory:") {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  }

  const db = new DatabaseSync(databasePath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);
  applyMigrations(db);

  dbInstance = db;
  dbPathLoaded = databasePath;
  return db;
}

export function closeDbForTests() {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      // ignore
    }
    dbInstance = null;
    dbPathLoaded = null;
  }
}

export function withTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore rollback error if already rolled back
    }
    throw err;
  }
}

interface BountyRow {
  id: string;
  source: string;
  repo: string;
  issue_number: number;
  issue_title: string;
  issue_url: string | null;
  issue_body: string;
  reward_cents: number;
  amount_shannons: string | null;
  display_ckb: string | null;
  currency: string | null;
  deadline: string;
  status: string;
  maintainer_json: string;
  contributor_json: string | null;
  acceptance_json: string;
  pull_request_json: string | null;
  timeline_json: string;
  terminal_confirmed: number;
  created_at: string;
  updated_at: string;
}

interface InvoicePublicRow {
  id: string;
  bounty_id: string;
  payment_hash: string;
  invoice_string: string | null;
  amount_cents: number;
  amount_shannons: string | null;
  display_ckb: string | null;
  network: string | null;
  rpc_status: string | null;
  currency_note: string;
  state: string;
  funding_confirmed: number;
  settlement_observed: number;
  created_at: string;
  expires_at: string | null;
  note: string;
}

function rowToInvoice(row: InvoicePublicRow | undefined): FiberInvoice | null {
  if (!row) return null;
  return {
    id: row.id,
    paymentHash: row.payment_hash,
    amountCents: row.amount_cents,
    amountShannons: row.amount_shannons ?? undefined,
    displayCkb: row.display_ckb ?? undefined,
    currencyNote: row.currency_note,
    state: row.state as InvoiceFixtureState,
    rpcStatus: row.rpc_status ?? null,
    network: (row.network as FiberInvoice["network"]) ?? "testnet",
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    fundingConfirmed: Boolean(row.funding_confirmed),
    settlementObserved: Boolean(row.settlement_observed),
    invoiceString: row.invoice_string,
    note: row.note,
  };
}

export function listLiveBounties(): Bounty[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM bounties ORDER BY updated_at DESC")
    .all() as unknown as BountyRow[];

  return rows.map((row) => hydrateBountyRow(row));
}

export function getLiveBountyById(id: string): Bounty | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM bounties WHERE id = ?")
    .get(id) as unknown as BountyRow | undefined;
  if (!row) return null;
  return hydrateBountyRow(row);
}

export function getLiveBountyByIdempotencyKey(
  idempotencyKey: string
): Bounty | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM bounties WHERE idempotency_key = ?")
    .get(idempotencyKey) as unknown as BountyRow | undefined;
  if (!row) return null;
  return hydrateBountyRow(row);
}

function hydrateBountyRow(row: BountyRow): Bounty {
  const db = getDb();
  // Explicitly select ONLY public invoice columns — NEVER select encrypted_preimage.
  const invRow = db
    .prepare(
      `SELECT id, bounty_id, payment_hash, invoice_string, amount_cents,
              amount_shannons, display_ckb, network, rpc_status, currency_note,
              state, funding_confirmed, settlement_observed, created_at, expires_at, note
       FROM fiber_invoices WHERE bounty_id = ?`
    )
    .get(row.id) as unknown as InvoicePublicRow | undefined;

  const verRow = db
    .prepare(
      "SELECT id FROM verifications WHERE bounty_id = ? ORDER BY COALESCE(timestamp, '') DESC LIMIT 1"
    )
    .get(row.id) as unknown as { id: string } | undefined;

  const rcptRow = db
    .prepare("SELECT id FROM receipts WHERE bounty_id = ? LIMIT 1")
    .get(row.id) as unknown as { id: string } | undefined;

  return {
    id: row.id,
    source: "live",
    localDraft: false,
    repo: row.repo,
    issueNumber: row.issue_number,
    issueTitle: row.issue_title,
    issueUrl: row.issue_url,
    issueBody: row.issue_body,
    rewardCents: row.reward_cents,
    amountShannons: row.amount_shannons ?? undefined,
    displayCkb: row.display_ckb ?? undefined,
    currency: (row.currency as Bounty["currency"]) ?? "CKB",
    deadline: row.deadline,
    status: row.status as BountyStatus,
    maintainer: JSON.parse(row.maintainer_json) as Person,
    contributor: row.contributor_json
      ? (JSON.parse(row.contributor_json) as Person)
      : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    acceptance: JSON.parse(row.acceptance_json) as Acceptance,
    pullRequest: row.pull_request_json
      ? (JSON.parse(row.pull_request_json) as PullRequest)
      : null,
    invoice: rowToInvoice(invRow),
    verificationId: verRow?.id ?? null,
    receiptId: rcptRow?.id ?? null,
    timeline: JSON.parse(row.timeline_json) as BountyTimeline,
    terminalConfirmed: Boolean(row.terminal_confirmed),
  };
}

export function getContributorPayout(bountyId: string): ContributorPayout | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM contributor_payouts WHERE bounty_id = ?")
    .get(bountyId) as
    | {
        id: string;
        bounty_id: string;
        contributor_id: string;
        amount_shannons: string;
        display_ckb: string;
        network: string;
        payout_invoice: string | null;
        payment_hash: string | null;
        idempotency_key: string;
        status: string;
        error_message: string | null;
        created_at: string;
        updated_at: string;
      }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    bountyId: row.bounty_id,
    contributorId: row.contributor_id,
    amountShannons: row.amount_shannons,
    displayCkb: row.display_ckb,
    network: row.network as ContributorPayout["network"],
    payoutInvoice: row.payout_invoice,
    paymentHash: row.payment_hash,
    idempotencyKey: row.idempotency_key,
    status: row.status as PayoutStatus,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function recordPaymentEvent(input: {
  bountyId: string;
  direction: "incoming_hold" | "outbound_payout";
  eventType: string;
  referenceId: string;
  amountShannons?: string | null;
  status: string;
  detail: string;
}) {
  const db = getDb();
  const id = `pe-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  db.prepare(
    `INSERT INTO payment_events (
      id, bounty_id, direction, event_type, reference_id, amount_shannons, status, detail, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.bountyId,
    input.direction,
    input.eventType,
    input.referenceId,
    input.amountShannons ?? null,
    input.status,
    input.detail,
    new Date().toISOString()
  );
}

export function listPaymentEvents(bountyId: string) {
  const db = getDb();
  return db
    .prepare(
      "SELECT * FROM payment_events WHERE bounty_id = ? ORDER BY created_at DESC"
    )
    .all(bountyId);
}

export function listLiveVerifications(): VerificationRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM verifications ORDER BY COALESCE(timestamp, '') DESC, id DESC"
    )
    .all() as unknown as Array<{
    id: string;
    bounty_id: string;
    pr_number: number;
    pr_title: string;
    merge_state: string;
    merge_commit: string | null;
    required_workflow: string;
    checks_json: string;
    snapshot_json: string;
    outcome: string;
    settlement: string;
    steps_json: string;
    failure_summary: string | null;
    timestamp: string | null;
  }>;

  return rows.map((r) => ({
    id: r.id,
    source: "live",
    bountyId: r.bounty_id,
    prNumber: r.pr_number,
    prTitle: r.pr_title,
    mergeState: r.merge_state as VerificationRecord["mergeState"],
    mergeCommit: r.merge_commit,
    requiredWorkflow: r.required_workflow,
    checks: JSON.parse(r.checks_json),
    snapshot: JSON.parse(r.snapshot_json),
    outcome: r.outcome as VerificationRecord["outcome"],
    settlement: r.settlement as VerificationRecord["settlement"],
    steps: JSON.parse(r.steps_json),
    failureSummary: r.failure_summary,
    timestamp: r.timestamp,
  }));
}

export function listLiveReceipts(): Receipt[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM receipts ORDER BY timestamp DESC")
    .all() as unknown as Array<{
    id: string;
    bounty_id: string;
    verification_id: string | null;
    verification_result: string;
    payment_state: string;
    fiber_reference: string | null;
    outcome: string;
    timestamp: string;
    version?: number;
  }>;

  return rows.map((r) => ({
    id: r.id,
    source: "live",
    version: r.version ?? 1,
    bountyId: r.bounty_id,
    verificationId: r.verification_id,
    verificationResult: r.verification_result as Receipt["verificationResult"],
    paymentState: r.payment_state,
    fiberReference: r.fiber_reference,
    outcome: r.outcome,
    timestamp: r.timestamp,
  }));
}

export function getLiveReceiptBundle(id: string) {
  const db = getDb();
  const receiptRow = db
    .prepare("SELECT * FROM receipts WHERE id = ?")
    .get(id) as
    | {
        id: string;
        bounty_id: string;
        verification_id: string | null;
        verification_result: string;
        payment_state: string;
        fiber_reference: string | null;
        outcome: string;
        timestamp: string;
        version?: number;
      }
    | undefined;
  if (!receiptRow) return null;

  const bounty = getLiveBountyById(receiptRow.bounty_id);
  if (!bounty) return null;

  const verifications = listLiveVerifications();
  const verification = receiptRow.verification_id
    ? verifications.find((v) => v.id === receiptRow.verification_id) ?? null
    : null;

  const receipt: Receipt = {
    id: receiptRow.id,
    source: "live",
    version: receiptRow.version ?? 1,
    bountyId: receiptRow.bounty_id,
    verificationId: receiptRow.verification_id,
    verificationResult:
      receiptRow.verification_result as Receipt["verificationResult"],
    paymentState: receiptRow.payment_state,
    fiberReference: receiptRow.fiber_reference,
    outcome: receiptRow.outcome,
    timestamp: receiptRow.timestamp,
  };

  return { receipt, bounty, verification };
}

export function listLiveActivity(): ActivityEvent[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM activity_events ORDER BY created_at DESC LIMIT 100")
    .all() as unknown as Array<{
    id: string;
    category: string;
    title: string;
    detail: string;
    bounty_id: string | null;
    status_label: string;
    created_at: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    source: "live",
    at: r.created_at,
    category: r.category as ActivityCategory,
    title: r.title,
    detail: r.detail,
    bountyId: r.bounty_id,
    statusLabel: r.status_label,
  }));
}

export function logActivityEvent(input: {
  category: ActivityCategory;
  title: string;
  detail: string;
  bountyId?: string | null;
  statusLabel: string;
}) {
  const db = getDb();
  const id = `act-live-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  db.prepare(
    `INSERT INTO activity_events (id, category, title, detail, bounty_id, status_label, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.category,
    input.title,
    input.detail,
    input.bountyId ?? null,
    input.statusLabel,
    new Date().toISOString()
  );
}
