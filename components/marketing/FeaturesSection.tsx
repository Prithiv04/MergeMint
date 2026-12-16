"use client";

import React from "react";
import {
  CheckCircle2,
  CircleDollarSign,
  FileCode2,
  GitMerge,
  Lock,
  ReceiptText,
  SlidersHorizontal,
  Terminal,
} from "lucide-react";
import { Reveal } from "@/components/shared/MotionPrimitives";

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="border-t border-slate-200/80 bg-[#F3F5F8] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB]">
            Core capabilities
          </span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-4xl">
            Everything needed to make bounties accountable.
          </h2>
          <p className="mt-3 text-base text-[#64748B]">
            Purpose-built primitives connecting repository acceptance rules to
            conditional hold-invoice lifecycles.
          </p>
        </Reveal>

        {/* Varied bento showcase */}
        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Feature 1 — Large showcase: Fiber-native funding */}
          <Reveal className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1D4ED8]">
                <CircleDollarSign className="h-3.5 w-3.5 text-[#2563EB]" />
                01 · Fiber-native funding
              </span>
              <span className="font-mono text-[11px] text-[#64748B]">
                Fixed-amount hold invoice
              </span>
            </div>
            <h3 className="mt-4 text-xl font-semibold text-[#0F172A]">
              Fund GitHub bounties through Fiber hold invoices and payment channels.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              Each funded bounty maps to a fixed-amount Fiber hold invoice.
              Funds stay held until MergeMint&apos;s backend either authorizes
              settlement with the preimage or requests cancellation.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-[#FAFAFB] p-4 sm:grid-cols-3">
              <div>
                <div className="text-[11px] text-[#64748B]">Invoice model</div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-[#0F172A]">
                  Single fixed amount
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Preimage custody</div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-[#0F172A]">
                  Backend-only
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Settlement mode</div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-[#059669]">
                  Full-invoice release
                </div>
              </div>
            </div>
          </Reveal>

          {/* Feature 2 — GitHub verification */}
          <Reveal
            delay={0.05}
            className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 sm:p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <span className="inline-flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
              <GitMerge className="h-3.5 w-3.5 text-[#059669]" />
              02 · GitHub verification
            </span>
            <h3 className="mt-4 text-xl font-semibold text-slate-900">
              Connect merged pull requests with predefined acceptance conditions.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              MergeMint binds the funded issue to the linked pull request and
              evaluates exact merge state before verification can succeed.
            </p>
            <div className="mt-5 space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-700">Issue #142</span>
                <span className="font-medium text-[#059669]">Linked → PR #158</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Merge target</span>
                <span>refs/heads/main</span>
              </div>
            </div>
          </Reveal>

          {/* Feature 3 — CI integrity */}
          <Reveal
            delay={0.08}
            className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6"
          >
            <span className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1D4ED8]">
              <Terminal className="h-3.5 w-3.5 text-[#2563EB]" />
              03 · CI integrity
            </span>
            <h3 className="mt-4 text-lg font-semibold text-[#0F172A]">
              Evaluate the required CI checks against the relevant commit.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              Check-runs are evaluated directly against the merge commit SHA,
              not stale branch pushes.
            </p>
            <div className="mt-4 space-y-1.5 font-mono text-[11px]">
              {["ci/unit-tests", "ci/checkout-e2e", "lint/typecheck"].map((c) => (
                <div
                  key={c}
                  className="flex items-center justify-between rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-[#0F172A]"
                >
                  <span>{c}</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                </div>
              ))}
            </div>
          </Reveal>

          {/* Feature 4 — Conditional settlement */}
          <Reveal
            delay={0.1}
            className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6"
          >
            <span className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1D4ED8]">
              <Lock className="h-3.5 w-3.5 text-[#2563EB]" />
              04 · Conditional settlement
            </span>
            <h3 className="mt-4 text-lg font-semibold text-[#0F172A]">
              Authorize settlement only after successful verification.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              If a required check fails, the PR remains unmerged, or protected
              files diverge, settlement remains blocked.
            </p>
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 font-mono text-[11px] text-amber-800">
              status: failed check → hold retained · settlement not authorized
            </div>
          </Reveal>

          {/* Feature 5 — Public evidence */}
          <Reveal
            delay={0.12}
            className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6"
          >
            <span className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1D4ED8]">
              <ReceiptText className="h-3.5 w-3.5 text-[#2563EB]" />
              05 · Public evidence
            </span>
            <h3 className="mt-4 text-lg font-semibold text-[#0F172A]">
              Generate receipts documenting the contribution and payment lifecycle.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              Shareable receipts list issue, PR, merge commit, CI checks,
              snapshot evaluation, and payment reference without sensitive keys.
            </p>
            <div className="mt-4 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 font-mono text-[11px] text-[#0F172A]">
              /receipt/rcpt-142 · verified & archived
            </div>
          </Reveal>

          {/* Feature 6 — Full-width Maintainer control */}
          <Reveal
            delay={0.14}
            className="lg:col-span-12 rounded-2xl border border-slate-200 bg-white p-6 sm:p-7"
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1D4ED8]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#2563EB]" />
                  06 · Maintainer control
                </span>
                <h3 className="mt-3 text-xl font-semibold text-[#0F172A]">
                  Maintain control over reward amounts, acceptance conditions and bounty policies.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  Maintainers decide which workflows are mandatory, which
                  acceptance files are snapshot-protected, and when a bounty
                  deadline or cancellation policy applies.
                </p>
              </div>
              <div className="lg:col-span-5 grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="rounded-xl border border-slate-200 bg-[#FAFAFB] p-3.5">
                  <FileCode2 className="h-4 w-4 text-[#2563EB]" />
                  <div className="mt-2 font-semibold text-[#0F172A]">
                    Protected paths
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#64748B]">
                    Explicitly chosen per bounty
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#FAFAFB] p-3.5">
                  <SlidersHorizontal className="h-4 w-4 text-[#2563EB]" />
                  <div className="mt-2 font-semibold text-[#0F172A]">
                    Policy notes
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#64748B]">
                    Visible before claim
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
