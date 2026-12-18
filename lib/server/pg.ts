import { neon } from "@neondatabase/serverless";
import type {
  ActivityCategory,
  ActivityEvent,
  Bounty,
  BountyStatus,
  BountyTimeline,
  FiberInvoice,
  InvoiceFixtureState,
  Person,
  PullRequest,
  Receipt,
  VerificationRecord,
} from "@/lib/types";

let schemaPromise: Promise<void> | null = null;

export function isPgEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return neon(url);
}

export async function ensurePgSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      github_id TEXT UNIQUE,
      handle TEXT NOT NULL,
      name TEXT NOT NULL,
      avatar_url TEXT,
      created_at TEXT NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS bounties (
      id TEXT PRIMARY KEY,
      repo TEXT NOT NULL,
      issue_number INTEGER NOT NULL,
      issue_title TEXT NOT NULL,
      issue_url TEXT,
      issue_body TEXT NOT NULL,
      amount_shannons TEXT NOT NULL,
      display_ckb TEXT NOT NULL,
      deadline TEXT NOT NULL,
      status TEXT NOT NULL,
      maintainer_json TEXT NOT NULL,
      contributor_json TEXT,
      acceptance_json TEXT NOT NULL,
      pull_request_json TEXT,
      timeline_json TEXT NOT NULL,
      terminal_confirmed INTEGER NOT NULL DEFAULT 0,
      idempotency_key TEXT UNIQUE,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS hold_invoices (
      id TEXT PRIMARY KEY,
      bounty_id TEXT NOT NULL UNIQUE REFERENCES bounties(id) ON DELETE CASCADE,
      payment_hash TEXT NOT NULL UNIQUE,
      encrypted_preimage TEXT NOT NULL,
      amount_shannons TEXT NOT NULL,
      display_ckb TEXT NOT NULL,
      invoice_string TEXT NOT NULL,
      rpc_status TEXT NOT NULL,
      fixture_state TEXT NOT NULL,
      network TEXT NOT NULL,
      funding_confirmed INTEGER NOT NULL DEFAULT 0,
      settlement_observed INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      settled_at TEXT,
      cancelled_at TEXT
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS verifications (
      id TEXT PRIMARY KEY,
      bounty_id TEXT NOT NULL REFERENCES bounties(id) ON DELETE CASCADE,
      pr_number INTEGER NOT NULL,
      pr_title TEXT NOT NULL,
      outcome TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      steps_json TEXT NOT NULL,
      checks_json TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      summary TEXT NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS receipts (
      id TEXT PRIMARY KEY,
      bounty_id TEXT NOT NULL UNIQUE REFERENCES bounties(id) ON DELETE CASCADE,
      repo TEXT NOT NULL,
      issue_number INTEGER NOT NULL,
      pr_number INTEGER NOT NULL,
      amount_shannons TEXT NOT NULL,
      display_ckb TEXT NOT NULL,
      contributor_handle TEXT NOT NULL,
      maintainer_handle TEXT NOT NULL,
      payment_hash TEXT NOT NULL,
      settled_at TEXT NOT NULL,
      merge_commit TEXT NOT NULL,
      verification_id TEXT NOT NULL,
      network TEXT NOT NULL,
      summary TEXT NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS activity_events (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL,
      bounty_id TEXT,
      status_label TEXT NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS webhook_deliveries (
      delivery_id TEXT PRIMARY KEY,
      event_name TEXT NOT NULL,
      received_at TEXT NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS payment_events (
      id TEXT PRIMARY KEY,
      bounty_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      status TEXT NOT NULL,
      reference_id TEXT,
      detail TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS contributor_payouts (
      id TEXT PRIMARY KEY,
      bounty_id TEXT NOT NULL UNIQUE REFERENCES bounties(id) ON DELETE CASCADE,
      contributor_id TEXT NOT NULL,
      contributor_handle TEXT NOT NULL,
      payout_invoice TEXT NOT NULL,
      payment_hash TEXT NOT NULL,
      amount_shannons TEXT NOT NULL,
      network TEXT NOT NULL,
      status TEXT NOT NULL,
      idempotency_key TEXT NOT NULL UNIQUE,
      failure_reason TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      paid_at TEXT
    )
  `;
      await sql`CREATE INDEX IF NOT EXISTS idx_bounties_status ON bounties(status)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_bounties_repo ON bounties(repo)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_hold_invoices_bounty_id ON hold_invoices(bounty_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_hold_invoices_payment_hash ON hold_invoices(payment_hash)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_verifications_bounty_id ON verifications(bounty_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_payment_events_bounty_id ON payment_events(bounty_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_contributor_payouts_bounty_id ON contributor_payouts(bounty_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_activity_events_bounty_id ON activity_events(bounty_id)`;
    })();
  }
  return schemaPromise;
}

export async function listPgBounties(): Promise<Bounty[]> {
  await ensurePgSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT
      b.*,
      hi.id AS inv_id,
      hi.payment_hash AS inv_payment_hash,
      hi.amount_shannons AS inv_amount_shannons,
      hi.display_ckb AS inv_display_ckb,
      hi.invoice_string AS inv_invoice_string,
      hi.rpc_status AS inv_rpc_status,
      hi.fixture_state AS inv_fixture_state,
      hi.network AS inv_network,
      hi.funding_confirmed AS inv_funding_confirmed,
      hi.settlement_observed AS inv_settlement_observed,
      hi.note AS inv_note,
      hi.created_at AS inv_created_at,
      hi.expires_at AS inv_expires_at,
      v.id AS latest_verification_id,
      r.id AS receipt_id
    FROM bounties b
    LEFT JOIN hold_invoices hi ON hi.bounty_id = b.id
    LEFT JOIN LATERAL (
      SELECT id FROM verifications v2 WHERE v2.bounty_id = b.id ORDER BY v2.timestamp DESC LIMIT 1
    ) v ON TRUE
    LEFT JOIN receipts r ON r.bounty_id = b.id
    ORDER BY b.created_at DESC
  `) as Array<Record<string, unknown>>;

  return rows.map((row) => {
    const invoice: FiberInvoice | null = row.inv_id
      ? {
          id: String(row.inv_id),
          paymentHash: String(row.inv_payment_hash),
          amountCents: 0,
          amountShannons: String(row.inv_amount_shannons),
          displayCkb: String(row.inv_display_ckb),
          currencyNote: `Native CKB (${String(row.inv_network)} Fibt) hold invoice`,
          state: String(row.inv_fixture_state) as InvoiceFixtureState,
          rpcStatus: String(row.inv_rpc_status) as FiberInvoice["rpcStatus"],
          network: String(row.inv_network) as FiberInvoice["network"],
          createdAt: String(row.inv_created_at),
          expiresAt: String(row.inv_expires_at),
          fundingConfirmed: Boolean(row.inv_funding_confirmed),
          settlementObserved: Boolean(row.inv_settlement_observed),
          invoiceString: String(row.inv_invoice_string),
          note: String(row.inv_note),
        }
      : null;

    return {
      id: String(row.id),
      source: "live",
      localDraft: false,
      repo: String(row.repo),
      issueNumber: Number(row.issue_number),
      issueTitle: String(row.issue_title),
      issueUrl: row.issue_url ? String(row.issue_url) : null,
      issueBody: String(row.issue_body),
      rewardCents: 0,
      amountShannons: String(row.amount_shannons),
      displayCkb: String(row.display_ckb),
      currency: "CKB",
      deadline: String(row.deadline),
      status: String(row.status) as BountyStatus,
      maintainer: JSON.parse(String(row.maintainer_json)) as Person,
      contributor: row.contributor_json
        ? (JSON.parse(String(row.contributor_json)) as Person)
        : null,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
      acceptance: JSON.parse(String(row.acceptance_json)),
      pullRequest: row.pull_request_json
        ? (JSON.parse(String(row.pull_request_json)) as PullRequest)
        : null,
      invoice,
      verificationId: row.latest_verification_id
        ? String(row.latest_verification_id)
        : null,
      receiptId: row.receipt_id ? String(row.receipt_id) : null,
      timeline: JSON.parse(String(row.timeline_json)) as BountyTimeline,
      terminalConfirmed: Boolean(row.terminal_confirmed),
    };
  });
}

export async function listPgVerifications(): Promise<VerificationRecord[]> {
  await ensurePgSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM verifications ORDER BY timestamp DESC
  `) as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: String(row.id),
    source: "live",
    bountyId: String(row.bounty_id),
    prNumber: Number(row.pr_number),
    prTitle: String(row.pr_title),
    mergeState: "open",
    mergeCommit: null,
    requiredWorkflow: "ci/unit-tests",
    outcome: String(row.outcome) as VerificationRecord["outcome"],
    timestamp: String(row.timestamp),
    steps: JSON.parse(String(row.steps_json)),
    checks: JSON.parse(String(row.checks_json)),
    snapshot: JSON.parse(String(row.snapshot_json)),
    settlement: "not_authorized",
    failureSummary: null,
    summary: String(row.summary),
  }));
}

export async function listPgReceipts(): Promise<Receipt[]> {
  await ensurePgSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM receipts ORDER BY settled_at DESC
  `) as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: String(row.id),
    source: "live",
    bountyId: String(row.bounty_id),
    repo: String(row.repo),
    issueNumber: Number(row.issue_number),
    prNumber: Number(row.pr_number),
    rewardCents: 0,
    amountShannons: String(row.amount_shannons),
    displayCkb: String(row.display_ckb),
    currency: "CKB",
    contributorHandle: String(row.contributor_handle),
    maintainerHandle: String(row.maintainer_handle),
    paymentHash: String(row.payment_hash),
    settledAt: String(row.settled_at),
    timestamp: String(row.settled_at),
    mergeCommit: String(row.merge_commit),
    verificationId: String(row.verification_id),
    verificationResult: "passed",
    paymentState: "settled",
    fiberReference: String(row.payment_hash),
    outcome: "settled",
    network: String(row.network),
    summary: String(row.summary),
  }));
}

export async function listPgActivityEvents(): Promise<ActivityEvent[]> {
  await ensurePgSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM activity_events ORDER BY timestamp DESC LIMIT 100
  `) as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: String(row.id),
    source: "live",
    at: String(row.timestamp),
    timestamp: String(row.timestamp),
    category: String(row.category) as ActivityCategory,
    title: String(row.title),
    detail: String(row.detail),
    bountyId: row.bounty_id ? String(row.bounty_id) : null,
    statusLabel: String(row.status_label),
  }));
}

export async function getPgBountyById(id: string): Promise<Bounty | null> {
  const all = await listPgBounties();
  return all.find((b) => b.id === id) ?? null;
}

export async function getPgReceiptById(id: string): Promise<Receipt | null> {
  const all = await listPgReceipts();
  return all.find((r) => r.id === id) ?? null;
}

export async function recordPgWebhookDelivery(
  deliveryId: string,
  eventName: string
): Promise<boolean> {
  await ensurePgSchema();
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO webhook_deliveries (delivery_id, event_name, received_at)
    VALUES (${deliveryId}, ${eventName}, ${new Date().toISOString()})
    ON CONFLICT (delivery_id) DO NOTHING
    RETURNING delivery_id
  `) as Array<Record<string, unknown>>;
  return rows.length > 0;
}

export async function upsertPgUser(user: Person, githubId?: string | null): Promise<void> {
  await ensurePgSchema();
  const sql = getSql();
  await sql`
    INSERT INTO users (id, github_id, handle, name, avatar_url, created_at)
    VALUES (${user.id}, ${githubId ?? null}, ${user.handle}, ${user.name}, ${null}, ${new Date().toISOString()})
    ON CONFLICT (id) DO UPDATE SET
      handle = EXCLUDED.handle,
      name = EXCLUDED.name,
      avatar_url = EXCLUDED.avatar_url
  `;
}

export async function logPgActivityEvent(input: {
  id: string;
  timestamp: string;
  category: ActivityCategory;
  title: string;
  detail: string;
  bountyId?: string | null;
  statusLabel: string;
}): Promise<void> {
  await ensurePgSchema();
  const sql = getSql();
  await sql`
    INSERT INTO activity_events (id, timestamp, category, title, detail, bounty_id, status_label)
    VALUES (${input.id}, ${input.timestamp}, ${input.category}, ${input.title}, ${input.detail}, ${input.bountyId ?? null}, ${input.statusLabel})
    ON CONFLICT (id) DO NOTHING
  `;
}

export async function recordPgPaymentEvent(input: {
  id: string;
  bountyId: string;
  eventType: string;
  status: string;
  referenceId?: string | null;
  detail: string;
  createdAt: string;
}): Promise<void> {
  await ensurePgSchema();
  const sql = getSql();
  await sql`
    INSERT INTO payment_events (id, bounty_id, event_type, status, reference_id, detail, created_at)
    VALUES (${input.id}, ${input.bountyId}, ${input.eventType}, ${input.status}, ${input.referenceId ?? null}, ${input.detail}, ${input.createdAt})
    ON CONFLICT (id) DO NOTHING
  `;
}

export async function claimPgBounty(
  bountyId: string,
  contributor: Person,
  timeline: BountyTimeline,
  updatedAt: string
): Promise<boolean> {
  await ensurePgSchema();
  const sql = getSql();
  const rows = (await sql`
    UPDATE bounties
    SET status = 'claimed',
        contributor_json = ${JSON.stringify(contributor)},
        timeline_json = ${JSON.stringify(timeline)},
        updated_at = ${updatedAt}
    WHERE id = ${bountyId} AND status = 'funded' AND contributor_json IS NULL
    RETURNING id
  `) as Array<Record<string, unknown>>;
  return rows.length > 0;
}

export async function updatePgBountyPullRequest(
  bountyId: string,
  pr: PullRequest,
  updatedAt: string
): Promise<void> {
  await ensurePgSchema();
  const sql = getSql();
  await sql`
    UPDATE bounties
    SET pull_request_json = ${JSON.stringify(pr)},
        status = CASE WHEN status IN ('funded', 'claimed') THEN 'pr_submitted' ELSE status END,
        updated_at = ${updatedAt}
    WHERE id = ${bountyId}
  `;
}

export async function insertPgBountyWithOptionalInvoice(input: {
  bounty: Bounty;
  idempotencyKey?: string;
  encryptedPreimage?: string | null;
}): Promise<Bounty> {
  await ensurePgSchema();
  const sql = getSql();
  const { bounty, idempotencyKey, encryptedPreimage } = input;

  if (idempotencyKey) {
    const existing = (await sql`
      SELECT id FROM bounties WHERE idempotency_key = ${idempotencyKey} LIMIT 1
    `) as Array<{ id: string }>;
    if (existing.length > 0) {
      const found = await getPgBountyById(existing[0].id);
      if (found) return found;
    }
  }

  await upsertPgUser(bounty.maintainer);

  await sql`
    INSERT INTO bounties (
      id, repo, issue_number, issue_title, issue_url, issue_body,
      amount_shannons, display_ckb, deadline, status,
      maintainer_json, contributor_json, acceptance_json, pull_request_json,
      timeline_json, terminal_confirmed, idempotency_key, created_at, updated_at
    ) VALUES (
      ${bounty.id}, ${bounty.repo}, ${bounty.issueNumber}, ${bounty.issueTitle},
      ${bounty.issueUrl}, ${bounty.issueBody}, ${bounty.amountShannons},
      ${bounty.displayCkb}, ${bounty.deadline}, ${bounty.status},
      ${JSON.stringify(bounty.maintainer)}, ${bounty.contributor ? JSON.stringify(bounty.contributor) : null},
      ${JSON.stringify(bounty.acceptance)}, ${bounty.pullRequest ? JSON.stringify(bounty.pullRequest) : null},
      ${JSON.stringify(bounty.timeline)}, ${bounty.terminalConfirmed ? 1 : 0},
      ${idempotencyKey ?? null}, ${bounty.createdAt}, ${bounty.updatedAt}
    )
  `;

  if (bounty.invoice && encryptedPreimage) {
    await sql`
      INSERT INTO hold_invoices (
        id, bounty_id, payment_hash, encrypted_preimage, amount_shannons,
        display_ckb, invoice_string, rpc_status, fixture_state, network,
        funding_confirmed, settlement_observed, note, created_at, expires_at,
        settled_at, cancelled_at
      ) VALUES (
        ${bounty.invoice.id}, ${bounty.id}, ${bounty.invoice.paymentHash},
        ${encryptedPreimage}, ${bounty.invoice.amountShannons},
        ${bounty.invoice.displayCkb}, ${bounty.invoice.invoiceString},
        ${bounty.invoice.rpcStatus}, ${bounty.invoice.state},
        ${bounty.invoice.network}, ${bounty.invoice.fundingConfirmed ? 1 : 0},
        ${bounty.invoice.settlementObserved ? 1 : 0}, ${bounty.invoice.note},
        ${bounty.invoice.createdAt}, ${bounty.invoice.expiresAt},
        ${null}, ${null}
      )
    `;
  }

  return (await getPgBountyById(bounty.id)) ?? bounty;
}

export async function updatePgBountyStatus(
  bountyId: string,
  status: BountyStatus,
  timeline: BountyTimeline,
  updatedAt: string
): Promise<void> {
  await ensurePgSchema();
  const sql = getSql();
  await sql`
    UPDATE bounties
    SET status = ${status},
        timeline_json = ${JSON.stringify(timeline)},
        updated_at = ${updatedAt}
    WHERE id = ${bountyId}
  `;
}

export async function updatePgHoldInvoiceStatus(input: {
  bountyId: string;
  rpcStatus: string;
  fixtureState: string;
  fundingConfirmed: boolean;
  settlementObserved: boolean;
  note: string;
  settledAt?: string | null;
  cancelledAt?: string | null;
}): Promise<void> {
  await ensurePgSchema();
  const sql = getSql();
  await sql`
    UPDATE hold_invoices
    SET rpc_status = ${input.rpcStatus},
        fixture_state = ${input.fixtureState},
        funding_confirmed = ${input.fundingConfirmed ? 1 : 0},
        settlement_observed = ${input.settlementObserved ? 1 : 0},
        note = ${input.note},
        settled_at = COALESCE(${input.settledAt ?? null}, settled_at),
        cancelled_at = COALESCE(${input.cancelledAt ?? null}, cancelled_at)
    WHERE bounty_id = ${input.bountyId}
  `;
}

export async function insertPgVerification(v: VerificationRecord): Promise<void> {
  await ensurePgSchema();
  const sql = getSql();
  await sql`
    INSERT INTO verifications (
      id, bounty_id, pr_number, pr_title, outcome, timestamp,
      steps_json, checks_json, snapshot_json, summary
    ) VALUES (
      ${v.id}, ${v.bountyId}, ${v.prNumber}, ${v.prTitle}, ${v.outcome}, ${v.timestamp},
      ${JSON.stringify(v.steps)}, ${JSON.stringify(v.checks)},
      ${JSON.stringify(v.snapshot)}, ${v.failureSummary ?? v.outcome}
    )
    ON CONFLICT (id) DO NOTHING
  `;
}

export async function listPgPaymentEvents(bountyId: string) {
  await ensurePgSchema();
  const sql = getSql();
  return (await sql`
    SELECT id, bounty_id, event_type, status, reference_id, detail, created_at
    FROM payment_events
    WHERE bounty_id = ${bountyId}
    ORDER BY created_at DESC
  `) as Array<Record<string, unknown>>;
}

export async function getPgContributorPayout(bountyId: string) {
  await ensurePgSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM contributor_payouts WHERE bounty_id = ${bountyId} LIMIT 1
  `) as Array<Record<string, unknown>>;
  return rows[0] ?? null;
}

export async function upsertPgContributorPayout(input: {
  id: string;
  bountyId: string;
  contributorId: string;
  contributorHandle: string;
  payoutInvoice: string;
  paymentHash: string;
  amountShannons: string;
  network: string;
  status: string;
  idempotencyKey: string;
  failureReason?: string | null;
  createdAt: string;
  updatedAt: string;
  paidAt?: string | null;
}): Promise<void> {
  await ensurePgSchema();
  const sql = getSql();
  await sql`
    INSERT INTO contributor_payouts (
      id, bounty_id, contributor_id, contributor_handle, payout_invoice,
      payment_hash, amount_shannons, network, status, idempotency_key,
      failure_reason, created_at, updated_at, paid_at
    ) VALUES (
      ${input.id}, ${input.bountyId}, ${input.contributorId}, ${input.contributorHandle},
      ${input.payoutInvoice}, ${input.paymentHash}, ${input.amountShannons},
      ${input.network}, ${input.status}, ${input.idempotencyKey},
      ${input.failureReason ?? null}, ${input.createdAt}, ${input.updatedAt}, ${input.paidAt ?? null}
    )
    ON CONFLICT (bounty_id) DO UPDATE SET
      payout_invoice = EXCLUDED.payout_invoice,
      payment_hash = EXCLUDED.payment_hash,
      status = EXCLUDED.status,
      failure_reason = EXCLUDED.failure_reason,
      updated_at = EXCLUDED.updated_at,
      paid_at = COALESCE(EXCLUDED.paid_at, contributor_payouts.paid_at)
  `;
}

export async function insertPgHoldInvoice(input: {
  id: string;
  bountyId: string;
  paymentHash: string;
  encryptedPreimage: string;
  amountShannons: string;
  displayCkb: string;
  invoiceString: string;
  rpcStatus: string;
  fixtureState: string;
  network: string;
  note: string;
  createdAt: string;
  expiresAt: string;
}): Promise<void> {
  await ensurePgSchema();
  const sql = getSql();
  await sql`
    INSERT INTO hold_invoices (
      id, bounty_id, payment_hash, encrypted_preimage, amount_shannons,
      display_ckb, invoice_string, rpc_status, fixture_state, network,
      funding_confirmed, settlement_observed, note, created_at, expires_at,
      settled_at, cancelled_at
    ) VALUES (
      ${input.id}, ${input.bountyId}, ${input.paymentHash}, ${input.encryptedPreimage},
      ${input.amountShannons}, ${input.displayCkb}, ${input.invoiceString},
      ${input.rpcStatus}, ${input.fixtureState}, ${input.network},
      0, 0, ${input.note}, ${input.createdAt}, ${input.expiresAt}, NULL, NULL
    )
    ON CONFLICT (bounty_id) DO NOTHING
  `;
}
