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
            <div className="min-h-screen bg-[#FAFAFB] px-4 py-16 text-[#0F172A]">
              <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <MergeMintLogo theme="light" />
                  <p className="mt-6 text-sm text-[#64748B]">
                    Loading evidence receipt...
                  </p>
              </div>
            </div>
            );
    }
            return (
                <div className="min-h-screen bg-[#FAFAFB] px-4 py-16 text-[#0F172A]">
                  <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <MergeMintLogo theme="light" />
                      <h1 className="mt-6 text-xl font-semibold text-[#0F172A]">
                        Receipt not found
                      </h1>
                        <p className="mt-2 text-sm text-[#64748B]">
                          Receipt ID <span className="font-mono">{params.id}</span> was not
                          found in live records or demo fixtures.
                        </p>
                        <div className="mt-6 flex justify-center gap-3">
                          <Link
                            href="/app/receipts"
                            className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
                          >
                            Browse sample receipts
                          </Link>
                          <Link
                            href="/"
                            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                          >
                            Back to home
                          </Link>
                        </div>
                      </div>
                  </div>
                  );
  }

                  const {receipt, bounty, verification} = bundle;
                  const passed = receipt.verificationResult === "passed";

                  return (
                    <div className="min-h-screen bg-[#FAFAFB] text-[#0F172A] pb-16">
                      {/* Minimal public topbar */}
                        <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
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
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 cursor-pointer transition-colors"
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
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Back to receipts</span>
                          </Link>

                          {/* Document card */}
                            <article className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                              {/* Banner */}
                                <div className="border-b border-slate-200 bg-[#F8FAFC] px-6 py-6 sm:px-8">
                                  <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div>
                                        <div className="flex items-center gap-2 font-mono text-xs text-[#64748B]">
                                          <span>EVIDENCE RECEIPT</span>
                                          <span>·</span>
                                          <span>{receipt.id}</span>
                                        </div>
                                          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#0F172A]">
                                            {bounty.repo} #{bounty.issueNumber} — {bounty.issueTitle}
                                          </h1>
                                      </div>

                                      <span
                                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-semibold ${passed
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

                                    <p className="mt-3 text-sm text-[#64748B]">{receipt.outcome}</p>
                                  </div>

                                  {/* Core summary grid */}
                                  <div className="grid grid-cols-1 gap-6 p-6 sm:p-8">
                                      <dl className="divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-[#FAFAFB] px-5">
                                        <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                            <dt className="text-[#64748B]">Receipt ID</dt>
                                            <dd className="flex items-center gap-2 font-mono text-xs font-medium text-[#0F172A]">
                                              <span>{receipt.id}</span>
                                              <CopyButton value={receipt.id} theme="light" />
                                            </dd>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                            <dt className="text-[#64748B]">Bounty ID & reward</dt>
                                            <dd className="flex items-center gap-2 font-mono text-xs font-medium text-[#0F172A]">
                                              <span>
                                                {bounty.id} · {formatBountyReward(bounty)}
                                              </span>
                                              <CopyButton value={bounty.id} theme="light" />
                                            </dd>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                            <dt className="text-[#64748B]">GitHub issue</dt>
                                            <dd className="font-mono text-xs font-medium text-[#0F172A]">
                                              {bounty.repo} #{bounty.issueNumber}
                                            </dd>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                            <dt className="text-[#64748B]">Contributor</dt>
                                            <dd className="font-mono text-xs font-medium text-[#0F172A]">
                                              {bounty.contributor
                                                ? `${bounty.contributor.name} (@${bounty.contributor.handle})`
                                                : "—"}
                                            </dd>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                            <dt className="text-[#64748B]">Pull request</dt>
                                            <dd className="flex items-center gap-1.5 font-mono text-xs font-medium text-[#0F172A]">
                                              <GitMerge className="h-3.5 w-3.5 text-[#059669]" />
                                              <span>
                                                {bounty.pullRequest
                                                  ? `${bounty.pullRequest.title} (${bounty.pullRequest.state})`
                                                  : "None"}
                                              </span>
                                            </dd>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                            <dt className="text-[#64748B]">Merge commit SHA</dt>
                                            <dd className="flex items-center gap-2 font-mono text-xs font-medium text-[#0F172A]">
                                              <span>{verification?.mergeCommit ?? "Not merged"}</span>
                                              {verification?.mergeCommit && (
                                                <CopyButton value={verification.mergeCommit} theme="light" />
                                              )}
                                            </dd>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                            <dt className="text-[#64748B]">Verification timestamp</dt>
                                            <dd className="font-mono text-xs font-medium text-[#0F172A]">
                                              {formatDateTime(receipt.timestamp)}
                                            </dd>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                            <dt className="text-[#64748B]">Fiber payment reference</dt>
                                            <dd className="flex items-center gap-2 font-mono text-xs font-medium text-[#0F172A]">
                                              <span>{receipt.fiberReference ?? "Unavailable"}</span>
                                              {receipt.fiberReference && (
                                                <CopyButton value={receipt.fiberReference} theme="light" />
                                              )}
                                            </dd>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                            <dt className="text-[#64748B]">Payment lifecycle state</dt>
                                            <dd className="font-mono text-xs font-medium text-[#059669]">
                                              {receipt.paymentState}
                                            </dd>
                                        </div>
                                      </dl>

                                      {/* Required CI & Snapshot */}
                                      {verification && (
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                              <div className="rounded-xl border border-slate-200 bg-white p-5">
                                                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                                                  Required CI results
                                                </h2>
                                                <ul className="mt-3 space-y-2 text-xs">
                                                  {verification.checks.map((c) => (
                      <li
                        key={c.name}
                        className="flex items-start justify-between gap-2 rounded-lg bg-[#F8FAFC] px-3 py-2"
                      >
                        <span className="flex items-center gap-1.5 font-mono font-medium text-[#0F172A]">
                          {c.status === "passed" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-rose-600" />
                          )}
                          {c.name}
                        </span>
                        <span className="font-mono text-[11px] text-[#64748B]">
                          {c.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                    <FileCheck2 className="h-4 w-4 text-[#2563EB]" />
                    <span>Acceptance snapshot result</span>
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                    {verification.snapshot.summary}
                  </p>
                  <div className="mt-3 space-y-1.5 font-mono text-[11px]">
                    {verification.snapshot.paths.map((p) => (
                      <div
                        key={p.path}
                        className="flex items-center justify-between rounded-lg bg-[#F8FAFC] px-2.5 py-1.5"
                      >
                        <span className="truncate text-[#0F172A]">{p.path}</span>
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
                                                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs leading-relaxed text-[#64748B]">
                                                  <strong className="text-[#0F172A]">How to read this receipt:</strong>{" "}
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
