# MergeMint — Technical Architecture & Operations Guide

## 1. Architecture Overview
MergeMint separates public demo/illustrative state from live backend persistence and external integrations:
- **Frontend UI (Frozen):** Next.js App Router (`app/page.tsx` light landing page, `app/app/*` dark developer workspace, `app/receipt/[id]/page.tsx` public evidence viewer).
- **Backend Services (`lib/server/*`, `app/api/*`):**
  - `db.ts`: SQLite (`node:sqlite` `DatabaseSync`) with versioned migrations and `BEGIN IMMEDIATE` transactional state updates.
  - `crypto.ts`: Backend-only 32-byte preimage generation, SHA-256 payment hashing, AES-256-GCM preimage encryption, HMAC-SHA256 webhook signature verification, and signed session cookies.
  - `fiber-rpc.ts`: JSON-RPC 2.0 client verified against `nervosnetwork/fiber` (`node_info` with `pubkey` + `chain_hash` testnet guard, `new_invoice` hold invoices, `parse_invoice`, `get_invoice`, `settle_invoice`, `cancel_invoice`, `send_payment`, `get_payment`).
  - `github.ts`: GitHub OAuth sign-in, RS256 GitHub App JWT installation token exchange, PR/check-run/commit-status inspection, and branch SHA + protected file SHA-256 lookups.
  - `bounty-service.ts`: Deterministic verification, incoming hold-invoice settlement, and separate outbound contributor payout orchestration.

## 2. Authentication & Authorization
All live mutation endpoints unconditionally require a valid HMAC-signed HTTP-only `mergemint_session` cookie (`requireAuthenticatedSession()`):
- `POST /api/bounties`: Authenticated user becomes `bounty.maintainer`.
- `POST /api/bounties/[id]/claim`: Atomic SQLite transaction (`WHERE status = 'funded' AND contributor_json IS NULL`). Maintainers are blocked from self-claiming (`403`).
- `POST /api/bounties/[id]/cancel`: Maintainer-only (`bounty.maintainer.id === session.userId`).
- `POST /api/bounties/[id]/verify`: Allowed for maintainer, assigned contributor, or trusted `POST /api/webhooks/github` (verified via `X-Hub-Signature-256` + `webhook_deliveries` idempotency).
- `POST /api/bounties/[id]/sync-invoice`: Restricted to bounty maintainer or assigned contributor.
- `POST /api/bounties/[id]/payout`: Restricted to the bounty maintainer (`bounty.maintainer.id === session.userId`) after PR verification passes and the incoming hold invoice is confirmed settled.
- `POST /api/bounties/[id]/payout-invoice`: Restricted to the assigned contributor (`bounty.contributor.id === session.userId`).
- `GET /api/github/repos` & `GET /api/github/issues`: Require both an active authenticated session and the encrypted HTTP-only GitHub OAuth token cookie (`mergemint_gh_token`).
- `GET / POST /api/cron/reconcile`: Authenticated strictly via timing-safe `Authorization: Bearer <CRON_SECRET>` (`CRON_SECRET` must be at least 32 characters).

Startup live-mode secrets require `SESSION_SECRET` and `PREIMAGE_ENCRYPTION_KEY` of at least 32 characters. `encrypted_preimage` is never selected in public queries, logs, or API responses.

## 3. Verification Rules
`verifyLiveBountyContribution` evaluates:
1. PR references `#<issueNumber>` in title/body (or is already bound to the bounty) and belongs to `bounty.repo`.
2. PR targets the configured `baseBranch` (`pr.base.ref === acceptance.baseBranch`, default `main`).
3. PR is merged with a valid `merge_commit_sha` (when `requireMerge` is true).
4. Every check in `acceptance.requiredChecks` passed on `merge_commit_sha` via GitHub Check Runs, falling back to GitHub Commit Statuses (`statuses/{sha}`). Missing checks fail verification.
5. Every file in `acceptance.protectedPaths` matches its recorded baseline SHA-256 digest captured at `acceptance_snapshots.base_commit_sha`. Missing baselines, deleted files, or modified files mark verification `failed`/`mismatched` and block settlement.
6. Repeated verifications preserve the original `receipts.id` and increment `receipts.version`.

## 4. Native CKB-to-Shannons Conversion
Shared utility: `lib/ckb.ts` (`1 CKB = 100,000,000 Shannons`).
- User-facing CKB amounts are parsed from decimal strings (up to 8 decimal places) using pure `BigInt` math—never floating-point arithmetic.
- Canonical integer Shannons strings (`amount_shannons`) are stored in SQLite (`bounties`, `fiber_invoices`, `contributor_payouts`) and converted to hex (`shannonsToHex`) for Fiber RPC.
- Zero, negative, scientific-notation, >8 decimal, and >100M CKB values are rejected.

## 5. Fiber RPC Configuration
MergeMint does **not** default to mainnet and explicitly disallows `FIBER_NETWORK=mainnet`.
Required environment variables for a real Fiber testnet node:
- `FIBER_RPC_URL`: HTTP JSON-RPC endpoint of your MergeMint-controlled Fiber testnet node (e.g., `http://127.0.0.1:8227`).
- `FIBER_RPC_TOKEN`: Optional Bearer token if your Fiber RPC proxy enforces authentication.
- `FIBER_NETWORK`: `testnet` (default) or `devnet`.
- `FIBER_CURRENCY`: `Fibt` (testnet) or `Fibd` (devnet).
- `SESSION_SECRET` & `PREIMAGE_ENCRYPTION_KEY`: Minimum 32-character secrets.

## 6. Incoming Hold Invoice vs. Contributor Payout Model
Settling an incoming hold invoice and paying a contributor are **two separate operations**:
1. **Incoming Hold Invoice:** MergeMint generates a 32-byte `preimage`, stores `encryptPreimage(preimage)` in SQLite, and creates a fixed-amount hold invoice (`new_invoice` with `payment_hash`) on MergeMint's Fiber node.
2. **Funding:** Maintainer pays the `invoice_address` from an external Fiber wallet/node. MergeMint detects `Received` via `get_invoice` (`sync-invoice`).
3. **Verification & Hold Settlement:** After PR merge + CI + snapshot pass, MergeMint decrypts `preimage`, calls `settle_invoice`, and confirms `get_invoice` reports `Paid` (or retries via `POST /api/bounties/[id]/settle` and `reconcile`). Funds now reside on MergeMint's Fiber node (`settlementObserved = true`).
4. **Separate Contributor Payout:** The contributor submits their own testnet/devnet Fiber invoice (`POST /api/bounties/[id]/payout-invoice`). MergeMint validates currency (`Fibt`), absence of UDT scripts, and exact Shannons amount via `parse_invoice`, persists `payment_hash` before sending, reconciles via `get_payment`, and calls `send_payment` (`POST /api/bounties/[id]/payout`).
5. **Custody & Failure Recovery:**
   - MergeMint's backend holds custody of the incoming hold preimage and settled balance until outbound `send_payment` completes; MergeMint is **not** a trustless smart-contract escrow.
   - If `settle_invoice` fails transiently or times out, `bounty` remains `ready_for_settlement` (`settlement_observed = 0`) and is retried by `reconcile` or `POST /api/bounties/[id]/settle`.
   - If outbound `send_payment` returns `Inflight` or times out, `contributor_payouts` stays `in_flight` with its persisted `payment_hash` and is recovered via `get_payment` without re-sending blindly.

## 7. Demo vs. Live Behavior
- **Demo mode:** Uses static fixtures in `lib/demo-data.ts` + browser `localStorage` (`DemoStoreProvider`). Clearly badged `DEMO`. Never claims live Fiber or GitHub confirmations.
- **Live mode:** Persisted in SQLite (`source: "live"`), strictly gated by authentication and real RPC/GitHub responses.

## 8. Local Development & SQLite Backup / Restore
1. Copy `.env.example` to `.env.local` and configure secrets (`SESSION_SECRET`, `PREIMAGE_ENCRYPTION_KEY`, GitHub App/OAuth, `FIBER_RPC_URL`).
2. Install & run:
   ```powershell
   npm install
   npm test
   npm run typecheck
   npm run lint
   npm run dev
   ```
3. **SQLite Backup & Restore (`.data/mergemint.db`):**
   - Stop the server or run SQLite online backup (`VACUUM INTO 'backup.db'`), or copy `.data/mergemint.db` + `-wal`/`-shm` together while the server is stopped.
   - Restore by stopping the server and copying the backup file back to `.data/mergemint.db`.

## 9. Phase 2 Workflows (GitHub Pickers, Outbound Payout UI, Reconciliation)
- **GitHub Repository & Open Issue Pickers (`/app/bounties/new`):** When signed in via GitHub OAuth (`repo` scope), `GET /api/github/repos` loads accessible repositories and `GET /api/github/issues?repo=owner/name` loads open issues (excluding pull requests), auto-populating repository, base branch, issue number, title, body, URL, and labels while keeping manual entry available.
- **Contributor Payout Panel (`/app/bounties/[id]`):** Displays incoming hold vs. outbound payout states side-by-side (`GET /api/bounties/[id]`), lets the assigned contributor submit a testnet/devnet Fiber invoice (`POST /api/bounties/[id]/payout-invoice`), and lets the maintainer initiate `POST /api/bounties/[id]/payout` once verification passes, incoming hold is settled, and `FIBER_RPC_URL` is configured.
- **Background Reconciliation (`lib/server/reconcile.ts`):** Triggered via `/api/cron/reconcile` (`CRON_SECRET` Bearer auth). Uses an in-process concurrency guard (`409 RECONCILE_IN_PROGRESS`) and conditional SQLite transactions to sync pending invoices against Fiber RPC when configured and handle expired invoices / overdue bounty deadlines without fabricating unverified node confirmations.
