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
              <div className="min-h-screen bg-[#090B10] px-4 py-16 text-[#F5F6FA]">
                <div className="mx-auto max-w-xl rounded-lg border border-[#222936] bg-[#141821] p-8 text-center">
                  <MergeMintLogo theme="dark" />
                  <p className="mt-6 text-sm text-[#929BAA]">
                    Loading evidence receipt...
                  </p>
                </div>
              </div>
              );
    }
              return (
                    <div className="min-h-screen bg-[#090B10] px-4 py-16 text-[#F5F6FA]">
                      <div className="mx-auto max-w-xl rounded-lg border border-[#222936] bg-[#141821] p-8 text-center">
                        <MergeMintLogo theme="dark" />
                        <h1 className="mt-6 text-xl font-semibold text-[#F5F6FA]">
                          Receipt not found
                        </h1>
                          <p className="mt-2 text-sm text-[#929BAA]">
                            Receipt ID <span className="font-mono text-[#F5F6FA]">{params.id}</span> was not
                            found in live records or demo fixtures.
                          </p>
                          <div className="mt-6 flex justify-center gap-3">
                            <Link
                              href="/app/receipts"
                              className="rounded-md bg-[#6385FF] px-4 py-2 text-xs font-semibold text-[#090B10] hover:bg-[#7A98FF] transition-colors"
                            >
                              Browse sample receipts
                            </Link>
                            <Link
                              href="/"
                              className="rounded-md border border-[#222936] bg-[#10141C] px-4 py-2 text-xs font-semibold text-[#F5F6FA] hover:border-[#323C4F] hover:bg-[#181D27] transition-colors"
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
                      <div className="min-h-screen bg-[#090B10] text-[#F5F6FA] pb-16">
                        {/* Minimal public topbar */}
                          <header className="border-b border-[#222936] bg-[#090B10]/95 backdrop-blur-md">
                            <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
                              <Link href="/" className="focus:outline-none">
                                <MergeMintLogo theme="dark" />
                              </Link>
                              <div className="flex items-center gap-2.5">
                                <DemoBadge
                                  label={receipt.source === "live" ? "LIVE RECEIPT" : "DEMO RECEIPT"}
                                  theme="dark"
                                />
                                <button
                                  type="button"
                                  onClick={handleShare}
                                  className="inline-flex items-center gap-1.5 rounded-md border border-[#222936] bg-[#141821] px-3 py-1.5 text-xs font-medium text-[#F5F6FA] hover:border-[#323C4F] hover:bg-[#181D27] cursor-pointer transition-colors"
                                >
                                  {shared ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-[#20C997]" />
                                      <span>Link copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Share2 className="h-3.5 w-3.5 text-[#929BAA]" />
                                      <span>Share link</span>
                                    </>
                                  )}
                                </button>
                                <Link
                                  href="/app/receipts"
                                  className="rounded-md bg-[#6385FF] px-3.5 py-1.5 text-xs font-semibold text-[#090B10] hover:bg-[#7A98FF] transition-colors"
                                >
                                  Workspace
                                </Link>
                              </div>
                            </div>
                          </header>

                          <main className="mx-auto max-w-4xl px-4 pt-8 sm:px-6">
                            <Link
                              href="/app/receipts"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#929BAA] hover:text-[#F5F6FA] transition-colors"
                            >
                              <ArrowLeft className="h-3.5 w-3.5" />
                              <span>Back to receipts</span>
                            </Link>

                            {/* Document card */}
                              <article className="mt-4 overflow-hidden rounded-lg border border-[#222936] bg-[#141821]">
                                {/* Banner */}
                                  <div className="border-b border-[#222936] bg-[#10141C] px-6 py-6 sm:px-8">
                                    <div className="flex flex-wrap items-start justify-between gap-4">
                                      <div>
                                          <div className="flex items-center gap-2 font-mono text-xs text-[#929BAA]">
                                            <span>EVIDENCE RECEIPT</span>
                                            <span>·</span>
                                            <span>{receipt.id}</span>
                                          </div>
                                            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F6FA]">
                                              {bounty.repo} #{bounty.issueNumber} — {bounty.issueTitle}
                                            </h1>
                                        </div>

                                        <span
                                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-semibold ${passed
                                                ? "border-[#20C997]/25 bg-[#20C997]/10 text-[#20C997]"
                                                : "border-[#F07878]/25 bg-[#F07878]/10 text-[#F07878]"
                                            }`}
                                        >
                                          {passed ? (
                  <ShieldCheck className="h-4 w-4 text-[#20C997]" />
                                          ) : (
                  <XCircle className="h-4 w-4 text-[#F07878]" />
                                          )}
                                          <span>
                                            {passed ? "Verification passed" : "Verification failed"}
                                            {receipt.source !== "live" ? " (demo)" : ""}
                                          </span>
                                        </span>
                                      </div>

                                      <p className="mt-3 text-sm text-[#929BAA]">{receipt.outcome}</p>
                                    </div>

                                    {/* Core summary grid */}
                                    <div className="grid grid-cols-1 gap-6 p-6 sm:p-8">
                                        <dl className="divide-y divide-[#222936] rounded-md border border-[#222936] bg-[#10141C] px-5">
                                          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                              <dt className="text-[#929BAA]">Receipt ID</dt>
                                              <dd className="flex items-center gap-2 font-mono text-xs font-medium text-[#F5F6FA]">
                                                <span>{receipt.id}</span>
                                                <CopyButton value={receipt.id} theme="dark" />
                                              </dd>
                                          </div>
                                          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                              <dt className="text-[#929BAA]">Bounty ID & reward</dt>
                                              <dd className="flex items-center gap-2 font-mono text-xs font-medium text-[#F5F6FA]">
                                                <span>
                                                  {bounty.id} · {formatBountyReward(bounty)}
                                                </span>
                                                <CopyButton value={bounty.id} theme="dark" />
                                              </dd>
                                          </div>
                                          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                              <dt className="text-[#929BAA]">GitHub issue</dt>
                                              <dd className="font-mono text-xs font-medium text-[#F5F6FA]">
                                                {bounty.repo} #{bounty.issueNumber}
                                              </dd>
                                          </div>
                                          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                              <dt className="text-[#929BAA]">Contributor</dt>
                                              <dd className="font-mono text-xs font-medium text-[#F5F6FA]">
                                                {bounty.contributor
                                                  ? `${bounty.contributor.name} (@${bounty.contributor.handle})`
                                                  : "—"}
                                              </dd>
                                          </div>
                                          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                              <dt className="text-[#929BAA]">Pull request</dt>
                                              <dd className="flex items-center gap-1.5 font-mono text-xs font-medium text-[#F5F6FA]">
                                                <GitMerge className="h-3.5 w-3.5 text-[#20C997]" />
                                                <span>
                                                  {bounty.pullRequest
                                                    ? `${bounty.pullRequest.title} (${bounty.pullRequest.state})`
                                                    : "None"}
                                                </span>
                                              </dd>
                                          </div>
                                          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                              <dt className="text-[#929BAA]">Merge commit SHA</dt>
                                              <dd className="flex items-center gap-2 font-mono text-xs font-medium text-[#F5F6FA]">
                                                <span>{verification?.mergeCommit ?? "Not merged"}</span>
                                                {verification?.mergeCommit && (
                    <CopyButton value={verification.mergeCommit} theme="dark" />
                                                )}
                                              </dd>
                                          </div>
                                          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                              <dt className="text-[#929BAA]">Verification timestamp</dt>
                                              <dd className="font-mono text-xs font-medium text-[#F5F6FA]">
                                                {formatDateTime(receipt.timestamp)}
                                              </dd>
                                          </div>
                                          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                              <dt className="text-[#929BAA]">Fiber payment reference</dt>
                                              <dd className="flex items-center gap-2 font-mono text-xs font-medium text-[#F5F6FA]">
                                                <span>{receipt.fiberReference ?? "Unavailable"}</span>
                                                {receipt.fiberReference && (
                    <CopyButton value={receipt.fiberReference} theme="dark" />
                                                )}
                                              </dd>
                                          </div>
                                          <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                            <dt className="text-[#929BAA]">Payment lifecycle state</dt>
                                            <dd
                    passed ? "text-[#20C997]" : "text-[#929BAA]"
                  }`}
                >
                                            {receipt.paymentState}
                                          </dd>
                                        </div>
                                      </dl>

                                      {/* Required CI & Snapshot */}
                                      {verification && (
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                              <div className="rounded-md border border-[#222936] bg-[#10141C] p-5">
                                                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#F5F6FA]">
                                                  Required CI results
                                                </h2>
                                                <ul className="mt-3 space-y-2 text-xs">
                                                  {verification.checks.map((c) => (
                      <li
                        key={c.name}
                        className="flex items-start justify-between gap-2 rounded border border-[#222936] bg-[#141821] px-3 py-2"
                      >
                        <span className="flex items-center gap-1.5 font-mono font-medium text-[#F5F6FA]">
                          {c.status === "passed" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#20C997]" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-[#F07878]" />
                          )}
                          {c.name}
                        </span>
                        <span className="font-mono text-[11px] text-[#929BAA]">
                          {c.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-md border border-[#222936] bg-[#10141C] p-5">
                  <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#F5F6FA]">
                    <FileCheck2 className="h-4 w-4 text-[#6385FF]" />
                    <span>Acceptance snapshot result</span>
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#929BAA]">
                    {verification.snapshot.summary}
                  </p>
                  <div className="mt-3 space-y-1.5 font-mono text-[11px]">
                    {verification.snapshot.paths.map((p) => (
                      <div
                        key={p.path}
                        className="flex items-center justify-between rounded border border-[#222936] bg-[#141821] px-2.5 py-1.5"
                      >
                        <span className="truncate text-[#F5F6FA]">{p.path}</span>
                        <span
                          className={
                            p.matched ? "text-[#20C997]" : "text-[#F07878]"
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
                                                <div className="rounded-md border border-[#222936] bg-[#10141C] p-4 text-xs leading-relaxed text-[#929BAA]">
                                                  <strong className="text-[#F5F6FA]">How to read this receipt:</strong>{" "}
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
