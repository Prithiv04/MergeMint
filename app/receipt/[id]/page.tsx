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
        <div className="min-h-screen bg-[#F8FAF8] px-4 py-16 text-[#16231E]">
          <div className="mx-auto max-w-xl rounded-2xl border border-[#123B32]/15 bg-white p-8 text-center shadow-sm">
            <MergeMintLogo theme="light" />
            <p className="mt-6 text-sm text-[#66766E]">
              Loading evidence receipt...
            </p>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-[#F8FAF8] px-4 py-16 text-[#16231E]">
        <div className="mx-auto max-w-xl rounded-2xl border border-[#123B32]/15 bg-white p-8 text-center shadow-sm">
          <MergeMintLogo theme="light" />
          <h1 className="mt-6 text-xl font-semibold text-[#123B32]">
            Receipt not found
          </h1>
          <p className="mt-2 text-sm text-[#66766E]">
            Receipt ID <span className="font-mono">{params.id}</span> was not
            found in live records or demo fixtures.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/app/receipts"
              className="rounded-xl bg-[#123B32] px-4 py-2 text-xs font-semibold text-white"
            >
              Browse sample receipts
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-[#123B32]/15 px-4 py-2 text-xs font-semibold text-[#123B32]"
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
    <div className="min-h-screen bg-[#F8FAF8] text-[#16231E] pb-16">
      {/* Minimal public topbar */}
      <header className="border-b border-[#123B32]/10 bg-white/85 backdrop-blur-md">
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#123B32]/15 bg-white px-3 py-1.5 text-xs font-medium text-[#123B32] hover:bg-[#EEF6F0] cursor-pointer"
            >
              {shared ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#15966F]" />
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
              className="rounded-lg bg-[#123B32] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#15966F]"
            >
              Workspace
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-8 sm:px-6">
        <Link
          href="/app/receipts"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#66766E] hover:text-[#123B32]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to receipts</span>
        </Link>

        {/* Document card */}
        <article className="mt-4 overflow-hidden rounded-3xl border border-[#123B32]/15 bg-white shadow-[0_24px_60px_-26px_rgba(18,59,50,0.2)]">
          {/* Banner */}
          <div className="border-b border-[#123B32]/10 bg-[#EEF6F0]/70 px-6 py-6 sm:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs text-[#66766E]">
                  <span>EVIDENCE RECEIPT</span>
                  <span>·</span>
                  <span>{receipt.id}</span>
                </div>
                <h1 className="mt-2 text-2xl font-semibold text-[#123B32]">
                  {bounty.repo} #{bounty.issueNumber} — {bounty.issueTitle}
                </h1>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-semibold ${
                  passed
                    ? "border-[#15966F]/30 bg-[#E9F7EF] text-[#123B32]"
                    : "border-rose-600/20 bg-rose-50 text-rose-800"
                }`}
              >
                {passed ? (
                  <ShieldCheck className="h-4 w-4 text-[#15966F]" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-600" />
                )}
                <span>
                  {passed ? "Verification passed" : "Verification failed"} (demo)
                </span>
              </span>
            </div>

            <p className="mt-3 text-sm text-[#66766E]">{receipt.outcome}</p>
          </div>

          {/* Core summary grid */}
          <div className="grid grid-cols-1 gap-6 p-6 sm:p-8">
            <dl className="divide-y divide-[#123B32]/10 rounded-2xl border border-[#123B32]/10 bg-[#F8FAF8] px-5">
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-[#66766E]">Receipt ID</dt>
                <dd className="flex items-center gap-2 font-mono text-xs font-medium text-[#123B32]">
                  <span>{receipt.id}</span>
                  <CopyButton value={receipt.id} theme="light" />
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-[#66766E]">Bounty ID & reward</dt>
                <dd className="flex items-center gap-2 font-mono text-xs font-medium text-[#123B32]">
                  <span>
                    {bounty.id} · {formatBountyReward(bounty)}
                  </span>
                  <CopyButton value={bounty.id} theme="light" />
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-[#66766E]">GitHub issue</dt>
                <dd className="font-mono text-xs font-medium text-[#123B32]">
                  {bounty.repo} #{bounty.issueNumber}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-[#66766E]">Contributor</dt>
                <dd className="font-mono text-xs font-medium text-[#123B32]">
                  {bounty.contributor
                    ? `${bounty.contributor.name} (@${bounty.contributor.handle})`
                    : "—"}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-[#66766E]">Pull request</dt>
                <dd className="flex items-center gap-1.5 font-mono text-xs font-medium text-[#123B32]">
                  <GitMerge className="h-3.5 w-3.5 text-[#15966F]" />
                  <span>
                    {bounty.pullRequest
                      ? `${bounty.pullRequest.title} (${bounty.pullRequest.state})`
                      : "None"}
                  </span>
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-[#66766E]">Merge commit SHA</dt>
                <dd className="flex items-center gap-2 font-mono text-xs font-medium text-[#123B32]">
                  <span>{verification?.mergeCommit ?? "Not merged"}</span>
                  {verification?.mergeCommit && (
                    <CopyButton value={verification.mergeCommit} theme="light" />
                  )}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-[#66766E]">Verification timestamp</dt>
                <dd className="font-mono text-xs font-medium text-[#123B32]">
                  {formatDateTime(receipt.timestamp)}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-[#66766E]">Fiber payment reference</dt>
                <dd className="flex items-center gap-2 font-mono text-xs font-medium text-[#123B32]">
                  <span>{receipt.fiberReference ?? "Unavailable"}</span>
                  {receipt.fiberReference && (
                    <CopyButton value={receipt.fiberReference} theme="light" />
                  )}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <dt className="text-[#66766E]">Payment lifecycle state</dt>
                <dd className="font-mono text-xs font-medium text-[#15966F]">
                  {receipt.paymentState}
                </dd>
              </div>
            </dl>

            {/* Required CI & Snapshot */}
            {verification && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#123B32]/12 bg-white p-5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#123B32]">
                    Required CI results
                  </h2>
                  <ul className="mt-3 space-y-2 text-xs">
                    {verification.checks.map((c) => (
                      <li
                        key={c.name}
                        className="flex items-start justify-between gap-2 rounded-lg bg-[#F8FAF8] px-3 py-2"
                      >
                        <span className="flex items-center gap-1.5 font-mono font-medium text-[#123B32]">
                          {c.status === "passed" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#15966F]" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-rose-600" />
                          )}
                          {c.name}
                        </span>
                        <span className="font-mono text-[11px] text-[#66766E]">
                          {c.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-[#123B32]/12 bg-white p-5">
                  <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#123B32]">
                    <FileCheck2 className="h-4 w-4 text-[#15966F]" />
                    <span>Acceptance snapshot result</span>
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#66766E]">
                    {verification.snapshot.summary}
                  </p>
                  <div className="mt-3 space-y-1.5 font-mono text-[11px]">
                    {verification.snapshot.paths.map((p) => (
                      <div
                        key={p.path}
                        className="flex items-center justify-between rounded-lg bg-[#F8FAF8] px-2.5 py-1.5"
                      >
                        <span className="truncate text-[#123B32]">{p.path}</span>
                        <span
                          className={
                            p.matched ? "text-[#15966F]" : "text-rose-700"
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
            <div className="rounded-2xl border border-[#123B32]/12 bg-[#EEF6F0]/70 p-4 text-xs leading-relaxed text-[#66766E]">
              <strong className="text-[#123B32]">How to read this receipt:</strong>{" "}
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
