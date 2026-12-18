import { DatabaseSync } from "node:sqlite";
import { neon } from "@neondatabase/serverless";
import path from "node:path";

const apply = process.argv.includes("--apply");
const sqlitePath = process.env.DATABASE_PATH || path.join(process.cwd(), ".data", "mergemint.db");
const db = new DatabaseSync(sqlitePath, { readOnly: true });

const tables = [
  "users",
  "bounties",
  "hold_invoices",
  "verifications",
  "receipts",
  "activity_events",
  "webhook_deliveries",
  "payment_events",
  "contributor_payouts",
];

const counts = {};
for (const t of tables) {
  const row = db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get();
  counts[t] = Number(row?.c ?? 0);
}

console.log(JSON.stringify({ mode: apply ? "apply" : "dry-run", sqlitePath, counts }, null, 2));

if (!apply) {
  console.log("Dry-run complete. Pass --apply with DATABASE_URL set to migrate.");
  process.exit(0);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required when running with --apply.");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

for (const u of db.prepare("SELECT * FROM users").all()) {
  await sql`INSERT INTO users (id, github_id, handle, name, avatar_url, created_at) VALUES (${u.id}, ${u.github_id}, ${u.handle}, ${u.name}, ${u.avatar_url}, ${u.created_at}) ON CONFLICT DO NOTHING`;
}
for (const b of db.prepare("SELECT * FROM bounties").all()) {
  await sql`INSERT INTO bounties (id, repo, issue_number, issue_title, issue_url, issue_body, amount_shannons, display_ckb, deadline, status, maintainer_json, contributor_json, acceptance_json, pull_request_json, timeline_json, terminal_confirmed, idempotency_key, created_at, updated_at) VALUES (${b.id}, ${b.repo}, ${b.issue_number}, ${b.issue_title}, ${b.issue_url}, ${b.issue_body}, ${b.amount_shannons}, ${b.display_ckb}, ${b.deadline}, ${b.status}, ${b.maintainer_json}, ${b.contributor_json}, ${b.acceptance_json}, ${b.pull_request_json}, ${b.timeline_json}, ${b.terminal_confirmed}, ${b.idempotency_key}, ${b.created_at}, ${b.updated_at}) ON CONFLICT DO NOTHING`;
}
for (const hi of db.prepare("SELECT * FROM hold_invoices").all()) {
  await sql`INSERT INTO hold_invoices (id, bounty_id, payment_hash, encrypted_preimage, amount_shannons, display_ckb, invoice_string, rpc_status, fixture_state, network, funding_confirmed, settlement_observed, note, created_at, expires_at, settled_at, cancelled_at) VALUES (${hi.id}, ${hi.bounty_id}, ${hi.payment_hash}, ${hi.encrypted_preimage}, ${hi.amount_shannons}, ${hi.display_ckb}, ${hi.invoice_string}, ${hi.rpc_status}, ${hi.fixture_state}, ${hi.network}, ${hi.funding_confirmed}, ${hi.settlement_observed}, ${hi.note}, ${hi.created_at}, ${hi.expires_at}, ${hi.settled_at}, ${hi.cancelled_at}) ON CONFLICT DO NOTHING`;
}
for (const v of db.prepare("SELECT * FROM verifications").all()) {
  await sql`INSERT INTO verifications (id, bounty_id, pr_number, pr_title, outcome, timestamp, steps_json, checks_json, snapshot_json, summary) VALUES (${v.id}, ${v.bounty_id}, ${v.pr_number}, ${v.pr_title}, ${v.outcome}, ${v.timestamp}, ${v.steps_json}, ${v.checks_json}, ${v.snapshot_json}, ${v.summary}) ON CONFLICT DO NOTHING`;
}
for (const r of db.prepare("SELECT * FROM receipts").all()) {
  await sql`INSERT INTO receipts (id, bounty_id, repo, issue_number, pr_number, amount_shannons, display_ckb, contributor_handle, maintainer_handle, payment_hash, settled_at, merge_commit, verification_id, network, summary) VALUES (${r.id}, ${r.bounty_id}, ${r.repo}, ${r.issue_number}, ${r.pr_number}, ${r.amount_shannons}, ${r.display_ckb}, ${r.contributor_handle}, ${r.maintainer_handle}, ${r.payment_hash}, ${r.settled_at}, ${r.merge_commit}, ${r.verification_id}, ${r.network}, ${r.summary}) ON CONFLICT DO NOTHING`;
}
for (const a of db.prepare("SELECT * FROM activity_events").all()) {
  await sql`INSERT INTO activity_events (id, timestamp, category, title, detail, bounty_id, status_label) VALUES (${a.id}, ${a.timestamp}, ${a.category}, ${a.title}, ${a.detail}, ${a.bounty_id}, ${a.status_label}) ON CONFLICT DO NOTHING`;
}
for (const w of db.prepare("SELECT * FROM webhook_deliveries").all()) {
  await sql`INSERT INTO webhook_deliveries (delivery_id, event_name, received_at) VALUES (${w.delivery_id}, ${w.event_name}, ${w.received_at}) ON CONFLICT DO NOTHING`;
}
for (const p of db.prepare("SELECT * FROM payment_events").all()) {
  await sql`INSERT INTO payment_events (id, bounty_id, event_type, status, reference_id, detail, created_at) VALUES (${p.id}, ${p.bounty_id}, ${p.event_type}, ${p.status}, ${p.reference_id}, ${p.detail}, ${p.created_at}) ON CONFLICT DO NOTHING`;
}
for (const cp of db.prepare("SELECT * FROM contributor_payouts").all()) {
  await sql`INSERT INTO contributor_payouts (id, bounty_id, contributor_id, contributor_handle, payout_invoice, payment_hash, amount_shannons, network, status, idempotency_key, failure_reason, created_at, updated_at, paid_at) VALUES (${cp.id}, ${cp.bounty_id}, ${cp.contributor_id}, ${cp.contributor_handle}, ${cp.payout_invoice}, ${cp.payment_hash}, ${cp.amount_shannons}, ${cp.network}, ${cp.status}, ${cp.idempotency_key}, ${cp.failure_reason}, ${cp.created_at}, ${cp.updated_at}, ${cp.paid_at}) ON CONFLICT DO NOTHING`;
}

console.log("Migration to Neon PostgreSQL completed idempotently.");
