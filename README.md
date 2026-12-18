# MergeMint

**Fund the issue. Verify the merge. Release the reward.**

[![Next.js](https://img.shields.io/badge/Next.js-16.5-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Nervos CKB](https://img.shields.io/badge/Nervos-CKB%20%2F%20Fiber-3CC68A)](https://www.nervos.org/)
[![Network](https://img.shields.io/badge/Testnet-Pudge%20Testnet-orange)](https://explorer.nervos.org/aggron/)
[![CI](https://github.com/Prithiv04/MergeMint/actions/workflows/ci.yml/badge.svg)](https://github.com/Prithiv04/MergeMint/actions/workflows/ci.yml)

**MergeMint** is a GitHub-native, Fiber-powered open-source bounty platform built by **Team Hexecutioners** for the Nervos CKB & Fiber Network ecosystem.

It connects GitHub issues, contributor pull requests, automated CI and acceptance verification, and Nervos Fiber hold-invoice payment infrastructure into a single auditable workflow.

- **Live Application:** [https://merge-mint.vercel.app](https://merge-mint.vercel.app)
- **Repository:** [https://github.com/Prithiv04/MergeMint](https://github.com/Prithiv04/MergeMint)
- **Testnet:** Nervos CKB Pudge Testnet (`Fibt` / Fiber v0.10.1)

---

## Table of Contents

- [The Problem & Why It Matters](#the-problem--why-it-matters)
- [The MergeMint Solution](#the-mergemint-solution)
- [End-to-End Bounty Lifecycle](#end-to-end-bounty-lifecycle)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [GitHub Integration](#github-integration)
- [Fiber & Nervos CKB Integration](#fiber--nervos-ckb-integration)
- [Security & Trust Model](#security--trust-model)
- [Current Implementation Status](#current-implementation-status)
- [Local Setup & Environment Configuration](#local-setup--environment-configuration)
- [Database Setup & Migration](#database-setup--migration)
- [Development Commands](#development-commands)
- [API Overview](#api-overview)
- [Deployment](#deployment)
- [Known Limitations & Roadmap](#known-limitations--roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## The Problem & Why It Matters

Open-source maintainers want to fund specific GitHub issues, and contributors want confidence that verified work will be rewarded. Today, most bounty workflows suffer from:

1. **Fragmented verification:** Maintainers manually cross-check PRs, CI status, target branches, and protected files across GitHub tabs before approving payouts.
2. **Slow or high-friction settlement:** On-chain Layer 1 transfers for small or frequent issue bounties introduce confirmation delays and fee overhead.
3. **Opaque audit trails:** Contributors and sponsors lack a unified record linking the GitHub issue, PR commit SHA, CI check results, and payment state.

## The MergeMint Solution

MergeMint pairs **GitHub-native verification** with **Nervos Fiber Network hold invoices**:

- **GitHub-Native Workflow:** Maintainers sign in with GitHub OAuth, pick a repository and open issue, and define acceptance rules (required CI checks, base branch, merge requirement, and protected file paths).
- **Automated Evidence Evaluation:** A GitHub App webhook pipeline (`pull_request`, `check_suite`, `check_run`) verifies HMAC-SHA256 signatures, deduplicates deliveries, and evaluates PR linkage, merge state, CI check conclusions, and protected-path integrity.
- **Fiber Hold-Invoice Escrow:** Bounties are denominated in CKB (stored and accounted in exact Shannons using `BigInt`) and backed by Fiber hold invoices (`new_invoice` with server-generated payment hash and encrypted preimage).
- **Controlled Settlement & Payout:** Maintainers authorize settlement only after verification passes, followed by a separate contributor payout workflow.
- **Auditable History & Receipts:** Every lifecycle transition, verification run, payment event, and receipt is persisted and inspectable.

---

## End-to-End Bounty Lifecycle

```mermaid
flowchart LR
    A[1. Connect GitHub] --> B[2. Select Repo & Issue]
    B --> C[3. Create CKB Bounty]
    C --> D[4. Generate Fiber Hold Invoice]
    D --> E[5. Fund via Fiber]
    E --> F[6. Contributor Claims Issue]
    F --> G[7. Submit Linked PR]
    G --> H[8. GitHub Webhook & CI Evidence]
    H --> I[9. Verify Merge & Acceptance]
    I --> J[10. Authorize Settlement & Payout]
    J --> K[11. Audit History & Public Receipt]
```

1. **Connect GitHub:** Authenticate via GitHub OAuth (`repo` scope) to list accessible repositories and open issues.
2. **Select Repository & Issue:** Choose a repository where you have maintainer/push permissions and select an open issue.
3. **Create Bounty:** Specify the CKB reward amount (converted to exact Shannons), deadline, and acceptance criteria (base branch, required CI checks, protected paths).
4. **Generate Fiber Hold Invoice:** MergeMint generates a cryptographic preimage and payment hash, encrypts the preimage at rest, and requests a hold invoice from the connected Fiber node.
5. **Fund the Bounty:** A maintainer or sponsor pays the Fiber hold invoice. The invoice transitions to `Received` (held, not yet settled).
6. **Claim Issue:** A contributor claims the bounty in MergeMint (protected by transactional concurrency locks so only one claimant succeeds).
7. **Submit Linked PR:** The contributor opens a pull request referencing the issue (e.g., `Closes #1`).
8. **Receive Webhook & CI Evidence:** GitHub App webhooks deliver `pull_request`, `check_suite`, and `check_run` events with HMAC-SHA256 signatures.
9. **Verify Merge & Acceptance:** The verification engine checks PR linkage, merge status, target branch, required CI check conclusions, and protected-path snapshots.
10. **Authorize Settlement & Payout:** Once verification passes, the maintainer authorizes hold-invoice settlement (`settle_invoice`) and initiates the contributor payout (`send_payment` to the contributor's Fiber invoice).
11. **Audit History & Receipt:** MergeMint records activity events, payment events, and a shareable receipt at `/receipt/[id]`.

---

## Architecture

```mermaid
flowchart TB
    subgraph Client["Next.js App Router UI"]
        UI["Workspace (/app), Bounty Detail, Verification Centre, Public Receipts"]
    end

    subgraph API["Next.js API Routes (app/api/*)"]
        Auth["Auth & GitHub OAuth (/api/auth/*)"]
        Bounties["Bounty Lifecycle (/api/bounties/*)"]
        Webhooks["GitHub Webhooks (/api/webhooks/github)"]
        Cron["Reconciliation (/api/cron/reconcile)"]
    end

    subgraph Core["Service & Verification Layer (lib/server/*)"]
        BountySvc["bounty-service.ts"]
        Verifier["Verification Engine (PR, CI, Protected Paths)"]
        Crypto["HMAC-SHA256, AES-256-GCM Preimage Custody"]
        FiberClient["fiber-rpc.ts (JSON-RPC Client)"]
    end

    subgraph Data["Persistence"]
        PG["Neon PostgreSQL (Production via DATABASE_URL)"]
        SQLite["SQLite (Local Dev via .data/mergemint.db)"]
    end

    subgraph External["External Services"]
        GH["GitHub OAuth & GitHub App"]
        Fiber["Nervos Fiber Node (Pudge Testnet)"]
    end

    Client --> API
    API --> Core
    Core --> PG
    Core --> SQLite
    Auth <--> GH
    Webhooks <-- "Signed Events" --> GH
    FiberClient <--> Fiber
```

### Dual-Database Architecture

- **Production (Vercel):** Uses **Neon PostgreSQL** (`@neondatabase/serverless`) exclusively via `DATABASE_URL`. Production routes do not fall back to SQLite or `/tmp`.
- **Local Development:** Uses **SQLite** (`node:sqlite` at `.data/mergemint.db`) when `DATABASE_URL` is not configured, allowing zero-config local development and testing.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 16.5 (App Router, Turbopack) |
| **Language** | TypeScript 6.0 |
| **UI & Styling** | React 19, Tailwind CSS v4, Lucide Icons, Framer Motion, Recharts |
| **Production Database** | Neon PostgreSQL (`@neondatabase/serverless`) |
| **Local Database** | Node.js built-in SQLite (`node:sqlite`) |
| **Payment Network** | Nervos Fiber Network (v0.10.1 JSON-RPC, Pudge Testnet) |
| **GitHub Integration** | GitHub OAuth + GitHub App Webhooks (HMAC-SHA256) |
| **Testing** | Node.js native test runner (`node --test`) |
| **CI/CD** | GitHub Actions (`.github/workflows/ci.yml`) + Vercel |

---

## GitHub Integration

MergeMint uses two complementary GitHub integrations:

1. **GitHub OAuth (User Sign-In & Repo Picker):**
   - Authenticates users via `/api/auth/github` and `/api/auth/callback`.
   - Stores encrypted OAuth tokens in an `httpOnly` session cookie.
   - Verifies maintainer/push permissions before allowing bounty creation.
2. **GitHub App & Webhooks (Verification Evidence):**
   - Subscribes to `pull_request`, `check_suite`, and `check_run` events at `/api/webhooks/github`.
   - Verifies `X-Hub-Signature-256` using `GITHUB_WEBHOOK_SECRET` with timing-safe comparison.
   - Deduplicates deliveries by `X-GitHub-Delivery` ID in `webhook_deliveries` so replays are idempotent.

---

## Fiber & Nervos CKB Integration

- **Exact CKB Accounting:** All amounts are parsed and formatted using `BigInt` in `lib/ckb.ts` (`1 CKB = 100,000,000 Shannons`), preventing floating-point rounding errors.
- **Testnet Guardrail:** `assertValidFiberNodeNetwork()` in `lib/server/fiber-rpc.ts` validates the node's chain hash and rejects mainnet connections.
- **Hold-Invoice Flow:**
  - `new_invoice` creates a hold invoice with a server-generated `payment_hash`.
  - `get_invoice` / `sync-invoice` polls invoice status (`Open`, `Received`, `Paid`, `Cancelled`, `Expired`).
  - `settle_invoice` releases the preimage to settle the incoming hold invoice after verification passes.
  - `send_payment` executes the separate outbound contributor payout.
- **Note on Identifiers:** Fiber `payment_hash` values are off-chain Fiber payment identifiers, distinct from Nervos CKB Layer 1 transaction hashes.

---

## Security & Trust Model

MergeMint is transparent about its current trust boundaries:

- **Backend-Controlled Verification & Preimage Custody:** Verification decisions and hold-invoice preimages are currently managed by the MergeMint backend. Preimages are encrypted at rest with `PREIMAGE_ENCRYPTION_KEY` and never returned in public API responses, but the system is **not** trustless—maintainers and contributors trust the MergeMint backend to evaluate GitHub evidence accurately and release preimages according to the verification rules.
- **Webhook Integrity:** All incoming GitHub webhooks are verified via HMAC-SHA256 (`GITHUB_WEBHOOK_SECRET`) and deduplicated by delivery ID.
- **Concurrency & Authorization:**
  - Bounty claims use database transactions to prevent race conditions.
  - Maintainer-only actions (invoice generation, settlement, payout, cancellation) enforce session ownership checks.
  - Cron reconciliation (`/api/cron/reconcile`) requires `CRON_SECRET` Bearer authentication.
- **RPC Protection:** When exposing a local Fiber node to Vercel via a tunnel, MergeMint uses `FIBER_RPC_TOKEN` Bearer authentication so the Fiber RPC port is never exposed unauthenticated.

---

## Current Implementation Status

### Demonstrated & Verified
- Live Next.js application deployed on Vercel (`https://merge-mint.vercel.app`).
- Neon PostgreSQL production persistence across bounty, invoice, verification, webhook, receipt, and history routes.
- GitHub OAuth sign-in and GitHub App webhook signature verification + delivery deduplication.
- Real Nervos Fiber v0.10.1 Pudge Testnet two-node setup with a **210 CKB** `ChannelReady` bidirectional channel.
- Real **1 CKB** Fiber hold-invoice payment confirmed in `Received` state on Pudge Testnet.
- Verification engine supporting PR linkage, CI check aggregation, commit status fallback, and protected-path checks.
- Automated test suite (30 tests across 9 suites), TypeScript typecheck, ESLint, and production build passing.

### Incomplete / Environment-Dependent
- **Hold-Invoice Settlement:** Full end-to-end hold-invoice settlement (`settle_invoice`) has not yet been completed on the live test bounty.
- **Contributor Payout:** Outbound contributor payout (`send_payment`) has not yet been completed; no contributor reward has been paid out.
- **Production Fiber RPC Access:** Vercel's access to Fiber RPC depends on an external `FIBER_RPC_URL` (e.g., an authenticated tunnel or hosted Fiber node). When unreachable, bounty creation still persists as `awaiting_funding` without fabricating invoices.

---

## Local Setup & Environment Configuration

### Prerequisites

- Node.js 20+ (with built-in `node:sqlite`)
- npm

### 1. Clone & Install

```bash
git clone https://github.com/Prithiv04/MergeMint.git
cd MergeMint
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `APP_URL` | Yes | Base URL for OAuth callbacks and receipt links (e.g. `http://localhost:3000` locally, `https://merge-mint.vercel.app` in production) |
| `DATABASE_URL` | Prod | Neon PostgreSQL connection string. When unset locally, MergeMint uses SQLite |
| `TEST_DATABASE_URL` | Optional | Isolated Neon branch connection string for running PostgreSQL integration tests |
| `DATABASE_PATH` | Optional | Local SQLite path (defaults to `.data/mergemint.db`) |
| `SESSION_SECRET` | Yes | 32+ byte secret for signing session cookies |
| `PREIMAGE_ENCRYPTION_KEY` | Yes | 32-byte hex/base64 key for encrypting Fiber hold-invoice preimages at rest |
| `CRON_SECRET` | Prod | Bearer token protecting `/api/cron/reconcile` |
| `GITHUB_CLIENT_ID` | Yes | GitHub OAuth App client ID |
| `GITHUB_CLIENT_SECRET` | Yes | GitHub OAuth App client secret |
| `GITHUB_APP_ID` | Optional | GitHub App ID for installation-scoped API access |
| `GITHUB_PRIVATE_KEY` | Optional | GitHub App private key (PEM) |
| `GITHUB_WEBHOOK_SECRET` | Optional | Secret for verifying `X-Hub-Signature-256` on `/api/webhooks/github` |
| `FIBER_RPC_URL` | Optional | Fiber node JSON-RPC endpoint (testnet/devnet only) |
| `FIBER_RPC_TOKEN` | Optional | Bearer token for authenticated Fiber RPC proxies |
| `FIBER_NETWORK` | Optional | `testnet` (default) or `devnet` (mainnet is disallowed) |
| `FIBER_CURRENCY` | Optional | Fiber currency code (`Fibt` on Pudge Testnet) |

> **Never commit `.env.local` or expose secret values.**

### 3. Start Local Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Database Setup & Migration

- **Local SQLite:** Schema is initialized automatically at `.data/mergemint.db` on first run.
- **Neon PostgreSQL:** Schema is initialized idempotently by `ensurePgSchema()` in `lib/server/pg.ts` when `DATABASE_URL` is set.
- **SQLite-to-Neon Migration:** `scripts/migrate-sqlite-to-neon.mjs` provides an explicit, idempotent migration utility with `--dry-run` support to copy existing SQLite records into Neon without modifying the source SQLite file.

---

## Development Commands

All scripts defined in `package.json`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle (`next build`) |
| `npm run start` | Start production server (`next start`) |
| `npm run lint` | Run ESLint (`eslint .`) |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run all automated tests (`node --import ./tests/register-alias.mjs --test tests/*.test.ts`) |

---

## API Overview

| Endpoint | Methods | Auth | Description |
| --- | --- | --- | --- |
| `/api/health` | `GET` | Public | Service health check |
| `/api/integrations/status` | `GET` | Public | Live status of GitHub, Fiber RPC, and Verifier |
| `/api/auth/github` | `GET` | Public | Initiates GitHub OAuth flow |
| `/api/auth/callback` | `GET` | Public | Handles GitHub OAuth callback |
| `/api/auth/me` | `GET` | Session | Returns current authenticated user |
| `/api/auth/logout` | `POST` | Session | Clears session cookies |
| `/api/github/repos` | `GET` | Session | Lists accessible GitHub repositories |
| `/api/github/issues` | `GET` | Session | Lists open issues for a repository |
| `/api/bounties` | `GET`, `POST` | Public / Session | Lists bounties or creates a new bounty |
| `/api/bounties/[id]` | `GET` | Public | Retrieves bounty details, payout, and payment events |
| `/api/bounties/[id]/invoice` | `POST` | Maintainer | Generates a Fiber hold invoice for a bounty |
| `/api/bounties/[id]/sync-invoice` | `POST` | Session | Syncs Fiber hold-invoice status |
| `/api/bounties/[id]/claim` | `POST` | Session | Claims an open bounty for a contributor |
| `/api/bounties/[id]/verify` | `POST` | Session | Runs PR/CI/acceptance verification |
| `/api/bounties/[id]/settle` | `POST` | Maintainer | Authorizes and settles a verified hold invoice |
| `/api/bounties/[id]/payout-invoice` | `POST` | Contributor | Submits contributor's Fiber payout invoice |
| `/api/bounties/[id]/payout` | `POST` | Maintainer | Executes contributor payout |
| `/api/bounties/[id]/cancel` | `POST` | Maintainer | Cancels an eligible bounty |
| `/api/verification` | `GET` | Public | Lists verification records |
| `/api/history` | `GET` | Public | Lists activity history events |
| `/api/receipts` | `GET` | Public | Lists bounty receipts |
| `/api/receipts/[id]` | `GET` | Public | Retrieves a single receipt |
| `/api/webhooks/github` | `POST` | HMAC-SHA256 | Receives and deduplicates GitHub App webhooks |
| `/api/cron/reconcile` | `POST` | `CRON_SECRET` | Reconciles open invoices and expired bounties |

---

## Deployment

MergeMint is deployed on **Vercel** from the `main` branch:

1. Configure all required production environment variables in Vercel (`APP_URL`, `DATABASE_URL`, `SESSION_SECRET`, `PREIMAGE_ENCRYPTION_KEY`, `CRON_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_WEBHOOK_SECRET`, and optionally `FIBER_RPC_URL` / `FIBER_RPC_TOKEN`).
2. Set the GitHub OAuth App **Authorization callback URL** to `https://merge-mint.vercel.app/api/auth/callback`.
3. Set the GitHub App **Webhook URL** to `https://merge-mint.vercel.app/api/webhooks/github` and subscribe to `pull_request`, `check_suite`, and `check_run`.

---

## Known Limitations & Roadmap

- **Complete Full Settlement & Payout Demo:** Execute `settle_invoice` and `send_payment` end-to-end on Pudge Testnet once PR verification is finalized.
- **Persistent Fiber RPC Hosting:** Replace temporary Quick Tunnels with a persistent, authenticated Fiber node endpoint for production.
- **Decentralized / Multi-Party Verification:** Reduce backend trust assumptions by exploring cryptographic attestations or multi-sig preimage custody.

---

## Contributing

1. Fork the repository and create a feature branch from `main`.
2. Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` before opening a pull request.
3. Keep changes focused and include tests for new server or verification behavior.

---

## License

This project is marked `"private": true` in `package.json` and does not currently include a separate `LICENSE` file. Contact **Team Hexecutioners** via [GitHub](https://github.com/Prithiv04/MergeMint) for licensing inquiries.

---

## Acknowledgements

- [Nervos Network](https://www.nervos.org/) & [Fiber Network](https://www.fiber.world/)
- [Neon](https://neon.tech/) for serverless PostgreSQL
- Built by **Team Hexecutioners**
