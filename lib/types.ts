export type DataSource = "demo" | "live";

export type BountyStatus =
  | "draft"
  | "awaiting_funding"
  | "funded"
  | "claimed"
  | "pr_submitted"
  | "verifying"
  | "ready_for_settlement"
  | "settled"
  | "cancellation_pending"
  | "cancelled"
  | "expired";

export type TimelineKey =
  | "created"
  | "funded"
  | "claimed"
  | "pr_submitted"
  | "verified"
  | "settlement_authorized"
  | "settled";

export interface Person {
  id: string;
  name: string;
  handle: string;
  role: "Maintainer" | "Contributor";
  initials: string;
}

export interface Acceptance {
  requireMerge: boolean;
  baseBranch?: string;
  requiredChecks: string[];
  protectedPaths: string[];
  snapshotNote: string;
  maintainerNotes: string;
}

export interface PullRequest {
  number: number;
  title: string;
  state: "open" | "merged" | "closed";
  headSha: string;
  mergeCommit: string | null;
}

export type InvoiceFixtureState =
  | "not_created"
  | "awaiting_funding"
  | "illustrative_held"
  | "illustrative_settled"
  | "cancel_requested"
  | "illustrative_cancelled"
  | "illustrative_expired";

export interface FiberInvoice {
  id: string;
  paymentHash: string;
  amountCents: number;
  amountShannons?: string;
  displayCkb?: string;
  currencyNote: string;
  state: InvoiceFixtureState;
  rpcStatus?: string | null;
  network?: "testnet" | "devnet" | "demo";
  createdAt: string;
  expiresAt: string | null;
  fundingConfirmed: boolean;
  settlementObserved: boolean;
  invoiceString?: string | null;
  note: string;
}

export type PayoutStatus =
  | "not_requested"
  | "awaiting_invoice"
  | "queued"
  | "in_flight"
  | "paid"
  | "failed";

export interface ContributorPayout {
  id: string;
  bountyId: string;
  contributorId: string;
  amountShannons: string;
  displayCkb: string;
  network: "testnet" | "devnet";
  payoutInvoice: string | null;
  paymentHash: string | null;
  idempotencyKey: string;
  status: PayoutStatus;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BountyTimeline {
  reached: TimelineKey[];
  current: TimelineKey | null;
  terminal: "cancellation_pending" | "cancelled" | "expired" | null;
  terminalNote: string | null;
}

export interface Bounty {
  id: string;
  source: DataSource;
  localDraft: boolean;
  repo: string;
  issueNumber: number;
  issueTitle: string;
  issueUrl: string | null;
  issueBody: string;
  rewardCents: number;
  amountShannons?: string;
  displayCkb?: string;
  currency?: "CKB" | "USD_DEMO";
  deadline: string;
  status: BountyStatus;
  maintainer: Person;
  contributor: Person | null;
  createdAt: string;
  updatedAt: string;
  acceptance: Acceptance;
  pullRequest: PullRequest | null;
  invoice: FiberInvoice | null;
  verificationId: string | null;
  receiptId: string | null;
  timeline: BountyTimeline;
  terminalConfirmed: boolean;
}

export type CheckStatus = "passed" | "failed" | "pending" | "not_started";

export interface CiCheck {
  name: string;
  status: CheckStatus;
  detail: string;
}

export interface SnapshotPath {
  path: string;
  expected: string;
  actual: string | null;
  matched: boolean | null;
}

export interface SnapshotResult {
  status: "matched" | "mismatch" | "pending" | "not_started";
  paths: SnapshotPath[];
  summary: string;
}

export interface VerificationStep {
  id: string;
  label: string;
  status: CheckStatus | "skipped";
  detail: string;
}

export interface VerificationRecord {
  id: string;
  source: DataSource;
  bountyId: string;
  prNumber: number;
  prTitle: string;
  mergeState: "open" | "merged" | "closed";
  mergeCommit: string | null;
  requiredWorkflow: string;
  checks: CiCheck[];
  snapshot: SnapshotResult;
  outcome: "passed" | "failed" | "mismatched" | "in_progress" | "not_started";
  settlement: "not_authorized" | "authorized";
  timestamp: string | null;
  steps: VerificationStep[];
  failureSummary: string | null;
}

export interface Receipt {
  id: string;
  source: DataSource;
  version?: number;
  bountyId: string;
  verificationId: string | null;
  verificationResult: "passed" | "failed" | "mismatched" | "not_run";
  paymentState: string;
  timestamp: string;
  fiberReference: string | null;
  outcome: string;
}

export type ActivityCategory = "bounty" | "github" | "verification" | "payment";

export interface ActivityEvent {
  id: string;
  source: DataSource;
  at: string;
  category: ActivityCategory;
  title: string;
  detail: string;
  bountyId: string | null;
  statusLabel: string;
}

export interface ActivityPoint {
  week: string;
  opened: number;
  verified: number;
  settled: number;
}

export interface Workspace {
  id: string;
  name: string;
  repo: string | null;
}

export interface DemoSettings {
  displayName: string;
  reducedMotion: boolean;
  notifyFunding: boolean;
  notifyVerification: boolean;
  notifySettlement: boolean;
  policyNote: string;
  workspaceId: string;
  fiberEndpoint: string;
}

export interface ReceiptBundle {
  receipt: Receipt;
  bounty: Bounty;
  verification: VerificationRecord | null;
}
