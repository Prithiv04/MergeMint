"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleDollarSign,
  FileText,
  GitBranch,
  Loader2,
  RefreshCw,
  ShieldCheck,
  WifiOff,
} from "lucide-react";

interface RepoOption {
  name: string;
  owner: string;
  fullName: string;
  url: string;
  defaultBranch: string;
  isPrivate: boolean;
}

interface IssueOption {
  number: number;
  title: string;
  body: string;
  url: string;
  state: string;
  labels: Array<{ name: string; color: string }>;
}
import { cn } from "@/lib/cn";
import { parseCkbToShannons, shannonsToCkbString } from "@/lib/ckb";
import { useDemoStore } from "@/hooks/use-demo-store";
import { demoRepositories } from "@/lib/demo-data";
import { DemoBadge } from "@/components/shared/DemoBadge";

const wizardSteps = [
  { num: 1, title: "Repository & issue", icon: GitBranch },
  { num: 2, title: "Reward", icon: CircleDollarSign },
  { num: 3, title: "Acceptance criteria", icon: ShieldCheck },
  { num: 4, title: "Review & fund", icon: FileText },
];

export default function CreateBountyWizardPage() {
  const router = useRouter();
  const {
    dataMode,
    githubConnected,
    integrations,
    createLocalBounty,
    refreshLiveData,
  } = useDemoStore();
  const isLiveWizard = dataMode === "live" || githubConnected;

  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [errorNeedsGitHub, setErrorNeedsGitHub] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [createdMode, setCreatedMode] = useState<"draft" | "awaiting_funding">(
    "awaiting_funding"
  );
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? `btyreq_${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`
      : `btyreq_${Date.now().toString(36)}`
  );

  // Form state (sample defaults only for unauthenticated demo exploration)
  const [repo, setRepo] = useState<string>(demoRepositories[0]);
  const [baseBranch, setBaseBranch] = useState<string>("main");
  const [issueUrl, setIssueUrl] = useState("");
  const [issueNumber, setIssueNumber] = useState("248");
  const [issueTitle, setIssueTitle] = useState(
    "Add deterministic timeout guard to hold-invoice poller"
  );
  const [issueBody, setIssueBody] = useState(
    "Ensure the polling loop aborts cleanly when the deadline passes and emits a structured timeout event without dropping state."
  );

  // GitHub picker state
  const [ghRepos, setGhRepos] = useState<RepoOption[]>([]);
  const [reposLoading, setReposLoading] = useState(true);
  const [reposStatus, setReposStatus] = useState<
    "idle" | "ready" | "empty" | "unavailable" | "error"
  >("idle");
  const [reposMessage, setReposMessage] = useState<string | null>(null);

  const [ghIssues, setGhIssues] = useState<IssueOption[]>([]);
  const [issuesLoading, setIssuesLoading] = useState(false);
  const [issuesStatus, setIssuesStatus] = useState<
    "idle" | "ready" | "empty" | "error"
  >("idle");
  const [issuesMessage, setIssuesMessage] = useState<string | null>(null);
  const [selectedLabels, setSelectedLabels] = useState<
    Array<{ name: string; color: string }>
  >([]);

  const loadIssuesForRepo = async (repoFullName: string) => {
    setIssuesLoading(true);
    setIssuesMessage(null);
    try {
      const res = await fetch(
        `/api/github/issues?repo=${encodeURIComponent(repoFullName)}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setIssuesStatus("error");
        setIssuesMessage(data?.error || "Unable to fetch open issues.");
        setGhIssues([]);
        return;
      }
      const data = (await res.json()) as { issues: IssueOption[] };
      setGhIssues(data.issues ?? []);
      setIssuesStatus((data.issues?.length ?? 0) > 0 ? "ready" : "empty");
    } catch {
      setIssuesStatus("error");
      setIssuesMessage("Network error while loading issues.");
      setGhIssues([]);
    } finally {
      setIssuesLoading(false);
    }
  };

  const loadGitHubRepos = async () => {
    setReposLoading(true);
    setReposMessage(null);
    await applyRepoFetch();
  };

  async function applyRepoFetch(isCancelled?: () => boolean) {
    try {
      const res = await fetch("/api/github/repos", { cache: "no-store" });
      if (isCancelled?.()) return;
      if (res.status === 401 || res.status === 503) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (isCancelled?.()) return;
        setReposStatus("unavailable");
        setReposMessage(
          data?.error ||
          "Sign in with GitHub OAuth to browse accessible repositories."
        );
        setGhRepos([]);
        return;
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (isCancelled?.()) return;
        setReposStatus("error");
        setReposMessage(data?.error || "Unable to load repositories.");
        return;
      }
      const data = (await res.json()) as { repos: RepoOption[] };
      if (isCancelled?.()) return;
      const list = data.repos ?? [];
      setGhRepos(list);
      setReposStatus(list.length > 0 ? "ready" : "empty");
      if (list.length > 0) {
        setRepo(list[0].fullName);
        setBaseBranch(list[0].defaultBranch || "main");
        // Clear demo defaults so live repo selection never inherits sample issue data
        setIssueNumber((prev) => (prev === "248" ? "" : prev));
        setIssueTitle((prev) =>
          prev === "Add deterministic timeout guard to hold-invoice poller"
            ? ""
            : prev
        );
        setIssueBody((prev) =>
          prev.startsWith("Ensure the polling loop aborts cleanly") ? "" : prev
        );
        setProtectedPathsText((prev) =>
          prev === "tests/acceptance/poller-timeout.spec.ts" ? "" : prev
        );
        const issuesRes = await fetch(
          `/api/github/issues?repo=${encodeURIComponent(list[0].fullName)}`,
          { cache: "no-store" }
        );
        if (isCancelled?.()) return;
        if (issuesRes.ok) {
          const issuesData = (await issuesRes.json()) as { issues: IssueOption[] };
          if (isCancelled?.()) return;
          setGhIssues(issuesData.issues ?? []);
          setIssuesStatus((issuesData.issues?.length ?? 0) > 0 ? "ready" : "empty");
        } else {
          const errJson = (await issuesRes.json().catch(() => null)) as {
            error?: string;
          } | null;
          setIssuesStatus("error");
          setIssuesMessage(errJson?.error || "Unable to load open issues.");
        }
      }
    } catch {
      if (isCancelled?.()) return;
      setReposStatus("error");
      setReposMessage("Network error while loading GitHub repositories.");
    } finally {
      if (!isCancelled?.()) {
        setReposLoading(false);
      }
    }
  }

  useEffect(() => {
    let cancelled = false;
    void applyRepoFetch(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, []);

  const [amountCkb, setAmountCkb] = useState("10");
  const [requireMerge, setRequireMerge] = useState(true);
  const [requiredChecksText, setRequiredChecksText] = useState(
    "ci/unit-tests, lint/typecheck"
  );
  const [protectedPathsText, setProtectedPathsText] = useState(
    "tests/acceptance/poller-timeout.spec.ts"
  );
  const [snapshotNote, setSnapshotNote] = useState(
    "Protected acceptance file must match the baseline commit hash."
  );
  const [deadline, setDeadline] = useState("2027-01-18");
  const [maintainerNotes, setMaintainerNotes] = useState(
    "Contributors may add unit tests under src/poller/__tests__."
  );

  let parsedShannons: string | null = null;
  let ckbValidationError: string | null = null;
  try {
    parsedShannons = parseCkbToShannons(amountCkb);
  } catch (err) {
    ckbValidationError =
      err instanceof Error ? err.message : "Invalid CKB amount.";
  }
  const normalizedCkb = parsedShannons
    ? shannonsToCkbString(parsedShannons)
    : "0";
  const parsedChecks = requiredChecksText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const parsedPaths = protectedPathsText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const validateStep = (targetStep: number): boolean => {
    setError(null);
    if (step === 1 && targetStep > 1) {
      if (!repo.trim()) {
        setError("Repository name is required.");
        return false;
      }
      const num = Number(issueNumber);
      if (!Number.isInteger(num) || num <= 0) {
        setError("Enter a valid positive GitHub issue number.");
        return false;
      }
      if (issueTitle.trim().length < 5) {
        setError("Issue title must be at least 5 characters.");
        return false;
      }
    }
    if (step === 2 && targetStep > 2) {
      if (!parsedShannons || ckbValidationError) {
        setError(ckbValidationError || "Enter a valid positive CKB amount.");
        return false;
      }
    }
    if (step === 3 && targetStep > 3) {
      if (parsedChecks.length === 0) {
        setError("Specify at least one required CI check.");
        return false;
      }
      if (!deadline) {
        setError("Choose a deadline date.");
        return false;
      }
    }
    return true;
  };

  const goToStep = (next: number) => {
    if (next < step || validateStep(next)) {
      setStep(next);
    }
  };

  const handleCreate = async (mode: "draft" | "awaiting_funding") => {
    if (!validateStep(4)) return;
    setSubmitting(true);
    setError(null);
    setErrorNeedsGitHub(false);

    const livePayload = {
      repo: repo.trim(),
      issueNumber: Number(issueNumber),
      issueTitle: issueTitle.trim(),
      issueUrl: issueUrl.trim() || null,
      issueBody: issueBody.trim(),
      amountCkb: normalizedCkb,
      deadline: new Date(`${deadline}T23:59:00.000Z`).toISOString(),
      requireMerge,
      baseBranch: baseBranch.trim() || "main",
      requiredChecks: parsedChecks,
      protectedPaths: parsedPaths,
      snapshotNote: snapshotNote.trim(),
      maintainerNotes: maintainerNotes.trim(),
      mode,
      idempotencyKey,
    };

    if (!isLiveWizard) {
      const created = createLocalBounty({
        ...livePayload,
        rewardCents: 0,
        amountShannons: parsedShannons ?? undefined,
      });
      setCreatedMode(mode);
      setCreatedId(created.id);
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/bounties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(livePayload),
      });

      const data = (await res.json().catch(() => null)) as {
        bounty?: { id: string };
        fiber?: {
          configured: boolean;
          invoiceCreated: boolean;
          code: string;
          message: string;
        };
        error?: string;
        code?: string;
      } | null;

      if (res.ok && data?.bounty) {
        await refreshLiveData();
        const params = new URLSearchParams({ created: "1" });
        if (data.fiber && !data.fiber.invoiceCreated && mode === "awaiting_funding") {
          params.set("fiber_status", data.fiber.code);
        }
        router.push(`/app/bounties/${data.bounty.id}?${params.toString()}`);
        return;
      }

      if (
        res.status === 401 ||
        data?.code === "UNAUTHORIZED" ||
        data?.code === "GITHUB_TOKEN_UNAVAILABLE"
      ) {
        setErrorNeedsGitHub(true);
      }
      setError(
        data?.error || `Failed to persist bounty (HTTP ${res.status}).`
      );
    } catch {
      setError(
        "Network error while contacting POST /api/bounties. No local demo fallback was created."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (createdId) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          <DemoBadge label="LOCAL DEMO RECORD CREATED" theme="light" />
        </div>
        <h2 className="mt-4 text-2xl font-semibold text-slate-900">
          {createdMode === "draft"
            ? "Bounty saved as a local demo draft"
            : "Bounty saved in demo mode"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Saved locally in browser state as{" "}
          <span className="font-mono font-medium text-blue-700">{createdId}</span>.
          {createdMode === "awaiting_funding"
            ? " Because no live Fiber RPC node is connected in this demo, no hold invoice was funded or confirmed."
            : " You can review it in the bounty list."}
        </p>

        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 flex items-start gap-2.5">
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Funding confirmation is never fabricated. Real funding requires a
            live MergeMint backend and connected Fiber node.
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/app/bounties/${createdId}`)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#1D4ED8] cursor-pointer transition-colors"
          >
            <span>Open bounty detail</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <Link
            href="/app/bounties"
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors"
          >
            View all bounties
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            {isLiveWizard ? (
              <>
                <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-700">
                  LIVE WIZARD
                </span>
                <span className="font-mono text-xs text-slate-500">
                  Persists to SQLite · GitHub authorization &amp; native CKB
                </span>
              </>
            ) : (
              <>
                <DemoBadge label="DEMO WIZARD" theme="light" />
                <span className="font-mono text-xs text-slate-500">
                  Demo mode active · switch to Live or Connect GitHub to persist to SQLite
                </span>
              </>
            )}
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            Create a bounty
          </h2>
        </div>
        <Link
          href="/app/bounties"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to bounties</span>
        </Link>
      </div>

      {/* Progress indicator */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {wizardSteps.map((s) => {
          const Icon = s.icon;
          const active = step === s.num;
          const done = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => goToStep(s.num)}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border p-3 text-left transition-colors cursor-pointer",
                active
                  ? "border-blue-300 bg-blue-50/70 text-blue-800 shadow-2xs"
                  : done
                    ? "border-slate-200 bg-white text-slate-900"
                    : "border-slate-200/80 bg-slate-50 text-slate-500 hover:text-slate-800"
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-semibold",
                  active
                    ? "border-blue-200 bg-white text-blue-700"
                    : "border-slate-200 bg-white text-slate-600"
                )}
              >
                {done ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : s.num}
              </span>
              <span className="text-xs font-medium flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 hidden sm:inline" />
                {s.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Form card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
            {errorNeedsGitHub && (
              <a
                href="/api/auth/github"
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1 font-medium text-blue-700 hover:bg-blue-50 shrink-0 transition-colors"
              >
                Connect GitHub
              </a>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              Step 1 — Repository and issue
            </h3>

            {/* Live GitHub Repository & Issue Picker */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Import from GitHub
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Pick an accessible repository and open issue, or edit fields
                    manually below.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={reposLoading}
                  onClick={() => void loadGitHubRepos()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50 cursor-pointer transition-colors"
                >
                  {reposLoading ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3 text-[#2563EB]" />
                  )}
                  <span>Refresh GitHub</span>
                </button>
              </div>

              {reposLoading ? (
                <div className="h-10 animate-pulse rounded-xl bg-slate-200/70" />
              ) : reposStatus === "unavailable" ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800">
                  <span>{reposMessage} Manual entry remains active below.</span>
                  <a
                    href="/api/auth/github"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 font-medium text-white hover:bg-[#1D4ED8] shrink-0 transition-colors"
                  >
                    Connect GitHub
                  </a>
                </div>
              ) : reposStatus === "error" ? (
                <p className="text-xs text-rose-700">{reposMessage}</p>
              ) : reposStatus === "empty" ? (
                <p className="text-xs text-slate-500">
                  No repositories found for the signed-in GitHub account.
                </p>
              ) : ghRepos.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600">
                      Select GitHub repository
                    </label>
                    <select
                      value={repo}
                      onChange={(e) => {
                        const selected = ghRepos.find(
                          (r) => r.fullName === e.target.value
                        );
                        setRepo(e.target.value);
                        if (selected) {
                          setBaseBranch(selected.defaultBranch || "main");
                        }
                        setSelectedLabels([]);
                        void loadIssuesForRepo(e.target.value);
                      }}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-[#2563EB] focus:outline-none cursor-pointer"
                    >
                      {ghRepos.map((r) => (
                        <option key={r.fullName} value={r.fullName}>
                          {r.fullName} ({r.defaultBranch})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-600">
                      Select open issue
                    </label>
                    {issuesLoading ? (
                      <div className="mt-1 h-9 animate-pulse rounded-lg bg-slate-200/70" />
                    ) : issuesStatus === "error" ? (
                      <p className="mt-2 text-xs text-rose-700">
                        {issuesMessage}
                      </p>
                    ) : issuesStatus === "empty" ? (
                      <p className="mt-2 text-xs text-slate-500">
                        No open issues found in {repo}.
                      </p>
                    ) : (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const picked = ghIssues.find(
                            (iss) => String(iss.number) === e.target.value
                          );
                          if (!picked) return;
                          setIssueNumber(String(picked.number));
                          setIssueTitle(picked.title);
                          setIssueUrl(picked.url);
                          setIssueBody(picked.body || "");
                          setSelectedLabels(picked.labels || []);
                        }}
                        className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-[#2563EB] focus:outline-none cursor-pointer"
                      >
                        <option value="" disabled>
                          Choose an open issue ({ghIssues.length})...
                        </option>
                        {ghIssues.map((iss) => (
                          <option key={iss.number} value={String(iss.number)}>
                            #{iss.number} — {iss.title}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              ) : null}

              {selectedLabels.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedLabels.map((lbl) => (
                    <span
                      key={lbl.name}
                      className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-medium text-blue-700"
                    >
                      {lbl.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Repository
                </label>
                <input
                  type="text"
                  value={repo}
                  onChange={(e) => setRepo(e.target.value)}
                  placeholder="owner/repo"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  GitHub repository slug.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Target branch
                </label>
                <input
                  type="text"
                  value={baseBranch}
                  onChange={(e) => setBaseBranch(e.target.value)}
                  placeholder="main"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Issue number
                </label>
                <input
                  type="number"
                  min={1}
                  value={issueNumber}
                  onChange={(e) => setIssueNumber(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                GitHub issue URL (optional)
              </label>
              <input
                type="url"
                value={issueUrl}
                onChange={(e) => setIssueUrl(e.target.value)}
                placeholder="https://github.com/owner/repo/issues/248"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Issue title
              </label>
              <input
                type="text"
                value={issueTitle}
                onChange={(e) => setIssueTitle(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Issue description preview
              </label>
              <textarea
                rows={4}
                value={issueBody}
                onChange={(e) => setIssueBody(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              Step 2 — Reward
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Fixed reward amount (Native CKB)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={amountCkb}
                  onChange={(e) => setAmountCkb(e.target.value)}
                  placeholder="10"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  {parsedShannons
                    ? `${normalizedCkb} CKB (${parsedShannons} Shannons)`
                    : ckbValidationError || "Invalid CKB amount"}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Settlement asset / rail
                </label>
                <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
                  Native CKB via Fiber Hold Invoice (1 CKB = 100,000,000 Shannons)
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
              <strong className="text-slate-900">Funding explanation:</strong>{" "}
              A Fiber hold invoice locks one fixed reward amount. It does not
              support partial payouts. Settlement is requested in full by
              MergeMint&apos;s backend only after verification succeeds.
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              Step 3 — Acceptance criteria
            </h3>

            <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={requireMerge}
                onChange={(e) => setRequireMerge(e.target.checked)}
                className="accent-[#2563EB]"
              />
              <span>Require pull request merge into target branch</span>
            </label>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Required CI checks (comma-separated)
              </label>
              <input
                type="text"
                value={requiredChecksText}
                onChange={(e) => setRequiredChecksText(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Protected acceptance file paths (comma-separated)
              </label>
              <input
                type="text"
                value={protectedPathsText}
                onChange={(e) => setProtectedPathsText(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Only listed paths are snapshot-locked. Other unit test changes
                are allowed unless explicitly added here.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Snapshot configuration note
                </label>
                <input
                  type="text"
                  value={snapshotNote}
                  onChange={(e) => setSnapshotNote(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Deadline
                </label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Maintainer notes
              </label>
              <textarea
                rows={3}
                value={maintainerNotes}
                onChange={(e) => setMaintainerNotes(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              Step 4 — Review and proceed to funding
            </h3>

            <dl className="divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-slate-50/70 px-4 text-xs">
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-slate-500">Repository & issue</dt>
                <dd className="font-mono text-slate-900">
                  {repo} #{issueNumber}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-slate-500">Issue title</dt>
                <dd className="text-right font-medium text-slate-900">
                  {issueTitle}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-slate-500">Fixed reward</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {parsedShannons
                    ? `${normalizedCkb} CKB (${parsedShannons} Shannons)`
                    : "Invalid"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-slate-500">Required CI checks</dt>
                <dd className="font-mono text-right text-slate-900">
                  {parsedChecks.join(", ")}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-slate-500">Protected snapshot paths</dt>
                <dd className="font-mono text-right text-slate-900">
                  {parsedPaths.length > 0 ? parsedPaths.join(", ") : "None"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-slate-500">Deadline</dt>
                <dd className="font-mono text-slate-900">{deadline}</dd>
              </div>
            </dl>

            {isLiveWizard ? (
              integrations?.fiber.state === "connected" ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
                  Connected to Fiber testnet node. Submitting{" "}
                  <strong>Create bounty &amp; await funding</strong> persists this
                  bounty to SQLite and creates a fixed native CKB hold invoice (
                  <code className="font-mono">Fibt</code>). Preimages remain
                  encrypted on the server.
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
                  <strong>Fiber RPC is not configured yet.</strong> You can
                  still persist this real bounty in SQLite as{" "}
                  <code className="font-mono">awaiting_funding</code>; no fake
                  invoice will be generated, and you can create the hold invoice
                  once <code className="font-mono">FIBER_RPC_URL</code> is connected.
                </div>
              )
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
                Demo mode is active: submitting saves this sample bounty locally
                in browser state. Switch to Live SQLite or Connect GitHub to
                create real database-backed bounties.
              </div>
            )}
          </div>
        )}

        {/* Wizard footer navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => goToStep(step - 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Previous</span>
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => goToStep(step + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#1D4ED8] cursor-pointer transition-colors"
            >
              <span>Next step</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleCreate("draft")}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50 cursor-pointer transition-colors"
              >
                Save as draft
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleCreate("awaiting_funding")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer transition-colors"
              >
                <span>
                  {submitting ? "Creating..." : "Create bounty & await funding"}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
