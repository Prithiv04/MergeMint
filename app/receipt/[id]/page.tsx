"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  FileCheck2,
  GitMerge,
  Share2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useDemoStore } from "@/hooks/use-demo-store";
import { formatBountyReward, formatDateTime } from "@/lib/format";
import type { ReceiptBundle } from "@/lib/types";
import { CopyButton } from "@/components/shared/CopyButton";
import { DemoBadge } from "@/components/shared/DemoBadge";
import { MergeMintLogo } from "@/components/shared/MergeMintLogo";

export default function PublicReceiptPage() {
  const params = useParams<{ id: string }>();
  const { getReceiptBundle } = useDemoStore();
  const [shared, setShared] = useState(false);
  const [remoteBundle, setRemoteBundle] = useState<ReceiptBundle | null>(null);
  const [lookupDone, setLookupDone] = useState(false);

  const localBundle = getReceiptBundle(params.id);

  useEffect(() => {
    if (localBundle) return;
    let cancelled = false;
    fetch(`/api/receipts/${encodeURIComponent(params.id)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? (res.json() as Promise<ReceiptBundle>) : null))
      .then((data) => {
        if (!cancelled) {
          setRemoteBundle(data);
          setLookupDone(true);
        }
      })
      .catch(() => {
        if (!cancelled) setLookupDone(true);
      });
    return () => {
      cancelled = true;
    };
  }, [localBundle, params.id]);

  const bundle = localBundle ?? remoteBundle;

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShared(true);
      window.setTimeout(() => setShared(false), 1800);
    } catch {
      // ignore
    }
  };

  if (!bundle) {
    if (!lookupDone) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] px-4 py-16 text-slate-900">
          <div className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <MergeMintLogo theme="light" />
            <p className="mt-6 text-sm text-slate-600">
              Loading evidence receipt...
            </p>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-[#F8FAFC] px-4 py-16 text-slate-900">
        <div className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <MergeMintLogo theme="light" />
          <h1 className="mt-6 text-xl font-semibold text-slate-900">
            Receipt not found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Receipt ID <span className="font-mono">{params.id}</span> was not
            found in live records or demo fixtures.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/app/receipts"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
            >
              Browse sample receipts
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { receipt, bounty, verification } = bundle;
  const passed = receipt.verificationResult === "passed";

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 pb-16">
      {/* Minimal public topbar */}
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="focus:outline-none">
            <MergeMintLogo theme="light" />
          </Link>
          <div className="flex items-center gap-2.5">
            <DemoBadge
              label={receipt.source === "live" ? "LIVE RECEIPT" : "DEMO RECEIPT"}
              theme="light"
            />
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors"
            >
              {shared ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#059669]" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share link</span>
                </>
              )}
            </button>
            <Link
              href="/app/receipts"
              className="rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
            >
              Workspace
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-8 sm:px-6">
        <Link
          href="/app/receipts"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to receipts</span>
        </Link>

        {/* Document card */}
        <article className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          {/* Banner */}
          <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-6 sm:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs text-slate-500">
                  <span>EVIDENCE RECEIPT</span>
                  <span>·</span>
                  <span>{receipt.id}</span>
                </div>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                  {bounty.repo} #{bounty.issueNumber} — {bounty.issueTitle}
                </h1>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-semibold ${
                  passed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {passed ? (
                  <ShieldCheck className="h-4 w-4 text-[#059669]" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-600" />
                )}
                <span>
                  {passed ? "Verification passed" : "Verification failed"}
                  {receipt.source !== "live" ? " (demo)" : ""}
                </span>
              </span>
            </div>

            <p className="mt-3 text-sm text-slate-600">{receipt.outcome}</p>
          </div>

          {/* Core summary grid */}
          <div className="grid grid-cols-1 gap-6 p-6 sm:p-8">
            <dl className="divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-slate-50/50 px-5">
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-slate-600">Receipt ID</dt>
                <dd className="flex items-center gap-2 font-mono text-xs font-medium text-slate-900">
                  <span>{receipt.id}</span>
                  <CopyButton value={receipt.id} theme="light" />
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-slate-600">Bounty ID & reward</dt>
                <dd className="flex items-center gap-2 font-mono text-xs font-medium text-slate-900">
                  <span>
                    {bounty.id} · {formatBountyReward(bounty)}
                  </span>
                  <CopyButton value={bounty.id} theme="light" />
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-slate-600">GitHub issue</dt>
                <dd className="font-mono text-xs font-medium text-slate-900">
                  {bounty.repo} #{bounty.issueNumber}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-slate-600">Contributor</dt>
                <dd className="font-mono text-xs font-medium text-slate-900">
                  {bounty.contributor
                    ? `${bounty.contributor.name} (@${bounty.contributor.handle})`
                    : "—"}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-slate-600">Pull request</dt>
                <dd className="flex items-center gap-1.5 font-mono text-xs font-medium text-slate-900">
                  <GitMerge className="h-3.5 w-3.5 text-[#059669]" />
                  <span>
                    {bounty.pullRequest
                      ? `${bounty.pullRequest.title} (${bounty.pullRequest.state})`
                      : "None"}
                  </span>
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-slate-600">Merge commit SHA</dt>
                <dd className="flex items-center gap-2 font-mono text-xs font-medium text-slate-900">
                  <span>{verification?.mergeCommit ?? "Not merged"}</span>
                  {verification?.mergeCommit && (
                    <CopyButton value={verification.mergeCommit} theme="light" />
                  )}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-slate-600">Verification timestamp</dt>
                <dd className="font-mono text-xs font-medium text-slate-900">
                  {formatDateTime(receipt.timestamp)}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-slate-600">Fiber payment reference</dt>
                <dd className="flex items-center gap-2 font-mono text-xs font-medium text-slate-900">
                  <span>{receipt.fiberReference ?? "Unavailable"}</span>
                  {receipt.fiberReference && (
                    <CopyButton value={receipt.fiberReference} theme="light" />
                  )}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-slate-600">Payment lifecycle state</dt>
                <dd
                  className={`font-mono text-xs font-medium ${
                    passed ? "text-[#059669]" : "text-slate-700"
                  }`}
                >
                  {receipt.paymentState}
                </dd>
              </div>
            </dl>

            {/* Required CI & Snapshot */}
            {verification && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                    Required CI results
                  </h2>
                  <ul className="mt-3 space-y-2 text-xs">
                    {verification.checks.map((c) => (
                      <li
                        key={c.name}
                        className="flex items-start justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2"
                      >
                        <span className="flex items-center gap-1.5 font-mono font-medium text-slate-900">
                          {c.status === "passed" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-rose-600" />
                          )}
                          {c.name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {c.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-900">
                    <FileCheck2 className="h-4 w-4 text-[#2563EB]" />
                    <span>Acceptance snapshot result</span>
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {verification.snapshot.summary}
                  </p>
                  <div className="mt-3 space-y-1.5 font-mono text-[11px]">
                    {verification.snapshot.paths.map((p) => (
                      <div
                        key={p.path}
                        className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5"
                      >
                        <span className="truncate text-slate-900">{p.path}</span>
                        <span
                          className={
                            p.matched ? "text-[#059669]" : "text-rose-700"
                          }
                        >
                          {p.matched ? "matched" : "mismatch"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Plain-English explanation */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs leading-relaxed text-slate-600">
              <strong className="text-slate-900">How to read this receipt:</strong>{" "}
              MergeMint&apos;s backend records the GitHub pull request, CI check
              outcomes, and acceptance snapshot evaluation alongside the Fiber
              hold-invoice state. Payment preimages are never included in
              receipts.{" "}
              {receipt.source === "live"
                ? "This record reflects backend-evaluated evidence stored in MergeMint's database."
                : "This page displays illustrative demo fixture data and does not represent an on-chain or live Fiber network confirmation."}
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
