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
      className="border-t border-[#123B32]/10 bg-[#EEF6F0]/55 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#15966F]">
            Core capabilities
          </span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#123B32] sm:text-4xl">
            Everything needed to make bounties accountable.
          </h2>
          <p className="mt-3 text-base text-[#66766E]">
            Purpose-built primitives connecting repository acceptance rules to
            conditional hold-invoice lifecycles.
          </p>
        </Reveal>

        {/* Varied bento showcase */}
        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Feature 1 — Large showcase: Fiber-native funding */}
          <Reveal className="lg:col-span-7 rounded-2xl border border-[#123B32]/12 bg-white p-6 sm:p-7 shadow-[0_14px_34px_-22px_rgba(18,59,50,0.22)]">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-lg bg-[#E9F7EF] px-2.5 py-1 text-xs font-semibold text-[#123B32]">
                <CircleDollarSign className="h-3.5 w-3.5 text-[#15966F]" />
                01 · Fiber-native funding
              </span>
              <span className="font-mono text-[11px] text-[#66766E]">
                Fixed-amount hold invoice
              </span>
            </div>
            <h3 className="mt-4 text-xl font-semibold text-[#16231E]">
              Fund GitHub bounties through Fiber hold invoices and payment channels.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#66766E]">
              Each funded bounty maps to a fixed-amount Fiber hold invoice.
              Funds stay held until MergeMint&apos;s backend either authorizes
              settlement with the preimage or requests cancellation.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-[#123B32]/10 bg-[#F8FAF8] p-4 sm:grid-cols-3">
              <div>
                <div className="text-[11px] text-[#66766E]">Invoice model</div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-[#123B32]">
                  Single fixed amount
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#66766E]">Preimage custody</div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-[#123B32]">
                  Backend-only
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#66766E]">Settlement mode</div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-[#15966F]">
                  Full-invoice release
                </div>
              </div>
            </div>
          </Reveal>

          {/* Feature 2 — GitHub verification */}
          <Reveal
            delay={0.05}
            className="lg:col-span-5 rounded-2xl border border-[#123B32]/12 bg-[#123B32] p-6 sm:p-7 text-white"
          >
            <span className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-[#B8F0D8]">
              <GitMerge className="h-3.5 w-3.5 text-[#91E7C0]" />
              02 · GitHub verification
            </span>
            <h3 className="mt-4 text-xl font-semibold text-white">
              Connect merged pull requests with predefined acceptance conditions.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#B8F0D8]/85">
              MergeMint binds the funded issue to the linked pull request and
              evaluates exact merge state before verification can succeed.
            </p>
            <div className="mt-5 space-y-2 rounded-xl border border-[#91E7C0]/20 bg-white/[0.06] p-3.5 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#B8F0D8]">Issue #142</span>
                <span className="text-[#91E7C0]">Linked → PR #158</span>
              </div>
              <div className="flex items-center justify-between text-white/80">
                <span>Merge target</span>
                <span>refs/heads/main</span>
              </div>
            </div>
          </Reveal>

          {/* Feature 3 — CI integrity */}
          <Reveal
            delay={0.08}
            className="lg:col-span-4 rounded-2xl border border-[#123B32]/12 bg-white p-6"
          >
            <span className="inline-flex items-center gap-2 rounded-lg bg-[#E9F7EF] px-2.5 py-1 text-xs font-semibold text-[#123B32]">
              <Terminal className="h-3.5 w-3.5 text-[#15966F]" />
              03 · CI integrity
            </span>
            <h3 className="mt-4 text-lg font-semibold text-[#16231E]">
              Evaluate the required CI checks against the relevant commit.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#66766E]">
              Check-runs are evaluated directly against the merge commit SHA,
              not stale branch pushes.
            </p>
            <div className="mt-4 space-y-1.5 font-mono text-[11px]">
              {["ci/unit-tests", "ci/checkout-e2e", "lint/typecheck"].map((c) => (
                <div
                  key={c}
                  className="flex items-center justify-between rounded-lg bg-[#F8FAF8] px-2.5 py-1.5 text-[#123B32]"
                >
                  <span>{c}</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#15966F]" />
                </div>
              ))}
            </div>
          </Reveal>

          {/* Feature 4 — Conditional settlement */}
          <Reveal
            delay={0.1}
            className="lg:col-span-4 rounded-2xl border border-[#123B32]/12 bg-white p-6"
          >
            <span className="inline-flex items-center gap-2 rounded-lg bg-[#E9F7EF] px-2.5 py-1 text-xs font-semibold text-[#123B32]">
              <Lock className="h-3.5 w-3.5 text-[#15966F]" />
              04 · Conditional settlement
            </span>
            <h3 className="mt-4 text-lg font-semibold text-[#16231E]">
              Authorize settlement only after successful verification.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#66766E]">
              If a required check fails, the PR remains unmerged, or protected
              files diverge, settlement remains blocked.
            </p>
            <div className="mt-4 rounded-xl border border-[#E8DDBB] bg-[#E8DDBB]/25 p-3 font-mono text-[11px] text-[#5C4612]">
              status: failed check → hold retained · settlement not authorized
            </div>
          </Reveal>

          {/* Feature 5 — Public evidence */}
          <Reveal
            delay={0.12}
            className="lg:col-span-4 rounded-2xl border border-[#123B32]/12 bg-white p-6"
          >
            <span className="inline-flex items-center gap-2 rounded-lg bg-[#E9F7EF] px-2.5 py-1 text-xs font-semibold text-[#123B32]">
              <ReceiptText className="h-3.5 w-3.5 text-[#15966F]" />
              05 · Public evidence
            </span>
            <h3 className="mt-4 text-lg font-semibold text-[#16231E]">
              Generate receipts documenting the contribution and payment lifecycle.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#66766E]">
              Shareable receipts list issue, PR, merge commit, CI checks,
              snapshot evaluation, and payment reference without sensitive keys.
            </p>
            <div className="mt-4 rounded-xl border border-[#123B32]/10 bg-[#F8FAF8] px-3 py-2.5 font-mono text-[11px] text-[#123B32]">
              /receipt/rcpt-142 · verified & archived
            </div>
          </Reveal>

          {/* Feature 6 — Full-width Maintainer control */}
          <Reveal
            delay={0.14}
            className="lg:col-span-12 rounded-2xl border border-[#123B32]/12 bg-gradient-to-r from-[#F8FAF8] via-white to-[#E9F7EF]/60 p-6 sm:p-7"
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 rounded-lg bg-[#E9F7EF] px-2.5 py-1 text-xs font-semibold text-[#123B32]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#15966F]" />
                  06 · Maintainer control
                </span>
                <h3 className="mt-3 text-xl font-semibold text-[#16231E]">
                  Maintain control over reward amounts, acceptance conditions and bounty policies.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#66766E]">
                  Maintainers decide which workflows are mandatory, which
                  acceptance files are snapshot-protected, and when a bounty
                  deadline or cancellation policy applies.
                </p>
              </div>
              <div className="lg:col-span-5 grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="rounded-xl border border-[#123B32]/10 bg-white p-3.5">
                  <FileCode2 className="h-4 w-4 text-[#15966F]" />
                  <div className="mt-2 font-semibold text-[#123B32]">
                    Protected paths
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#66766E]">
                    Explicitly chosen per bounty
                  </div>
                </div>
                <div className="rounded-xl border border-[#123B32]/10 bg-white p-3.5">
                  <SlidersHorizontal className="h-4 w-4 text-[#15966F]" />
                  <div className="mt-2 font-semibold text-[#123B32]">
                    Policy notes
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#66766E]">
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
