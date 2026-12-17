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
      className="border-t border-[#222936] bg-[#10141C] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#6385FF]">
            Core capabilities
          </span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#F5F6FA] sm:text-4xl">
            Everything needed to make bounties accountable.
          </h2>
          <p className="mt-3 text-base text-[#929BAA]">
            Purpose-built primitives connecting repository acceptance rules to
            conditional hold-invoice lifecycles.
          </p>
        </Reveal>

        {/* Varied bento showcase */}
        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Feature 1 — Large showcase: Fiber-native funding */}
          <Reveal className="lg:col-span-7 rounded-lg border border-[#222936] bg-[#141821] p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-md border border-[#6385FF]/25 bg-[#6385FF]/10 px-2.5 py-1 text-xs font-semibold text-[#9CB3FF]">
                <CircleDollarSign className="h-3.5 w-3.5 text-[#6385FF]" />
                01 · Fiber-native funding
              </span>
              <span className="font-mono text-[11px] text-[#929BAA]">
                Fixed-amount hold invoice
              </span>
            </div>
            <h3 className="mt-4 text-xl font-semibold text-[#F5F6FA]">
              Fund GitHub bounties through Fiber hold invoices and payment channels.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#929BAA]">
              Each funded bounty maps to a fixed-amount Fiber hold invoice.
              Funds stay held until MergeMint&apos;s backend either authorizes
              settlement with the preimage or requests cancellation.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3 rounded-md border border-[#222936] bg-[#10141C] p-4 sm:grid-cols-3">
              <div>
                <div className="text-[11px] text-[#929BAA]">Invoice model</div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-[#F5F6FA]">
                  Single fixed amount
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#929BAA]">Preimage custody</div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-[#F5F6FA]">
                  Backend-only
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#929BAA]">Settlement mode</div>
                <div className="mt-0.5 font-mono text-xs font-semibold text-[#20C997]">
                  Full-invoice release
                </div>
              </div>
            </div>
          </Reveal>

          {/* Feature 2 — GitHub verification */}
          <Reveal
            delay={0.05}
            className="lg:col-span-5 rounded-lg border border-[#222936] bg-[#141821] p-6 sm:p-7"
          >
            <span className="inline-flex items-center gap-2 rounded-md border border-[#6385FF]/25 bg-[#6385FF]/10 px-2.5 py-1 text-xs font-semibold text-[#9CB3FF]">
              <GitMerge className="h-3.5 w-3.5 text-[#20C997]" />
              02 · GitHub verification
            </span>
            <h3 className="mt-4 text-xl font-semibold text-[#F5F6FA]">
              Connect merged pull requests with predefined acceptance conditions.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#929BAA]">
              MergeMint binds the funded issue to the linked pull request and
              evaluates exact merge state before verification can succeed.
            </p>
            <div className="mt-5 space-y-2 rounded-md border border-[#222936] bg-[#10141C] p-3.5 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#F5F6FA]">Issue #142</span>
                <span className="font-medium text-[#20C997]">Linked → PR #158</span>
              </div>
              <div className="flex items-center justify-between text-[#929BAA]">
                <span>Merge target</span>
                <span>refs/heads/main</span>
              </div>
            </div>
          </Reveal>

          {/* Feature 3 — CI integrity */}
          <Reveal
            delay={0.08}
            className="lg:col-span-4 rounded-lg border border-[#222936] bg-[#141821] p-6"
          >
            <span className="inline-flex items-center gap-2 rounded-md border border-[#6385FF]/25 bg-[#6385FF]/10 px-2.5 py-1 text-xs font-semibold text-[#9CB3FF]">
              <Terminal className="h-3.5 w-3.5 text-[#6385FF]" />
              03 · CI integrity
            </span>
            <h3 className="mt-4 text-lg font-semibold text-[#F5F6FA]">
              Evaluate the required CI checks against the relevant commit.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#929BAA]">
              Check-runs are evaluated directly against the merge commit SHA,
              not stale branch pushes.
            </p>
            <div className="mt-4 space-y-1.5 font-mono text-[11px]">
              {["ci/unit-tests", "ci/checkout-e2e", "lint/typecheck"].map((c) => (
                <div
                  key={c}
                  className="flex items-center justify-between rounded border border-[#222936] bg-[#10141C] px-2.5 py-1.5 text-[#F5F6FA]"
                >
                  <span>{c}</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#20C997]" />
                </div>
              ))}
            </div>
          </Reveal>

          {/* Feature 4 — Conditional settlement */}
          <Reveal
            delay={0.1}
            className="lg:col-span-4 rounded-lg border border-[#222936] bg-[#141821] p-6"
          >
            <span className="inline-flex items-center gap-2 rounded-md border border-[#6385FF]/25 bg-[#6385FF]/10 px-2.5 py-1 text-xs font-semibold text-[#9CB3FF]">
              <Lock className="h-3.5 w-3.5 text-[#6385FF]" />
              04 · Conditional settlement
            </span>
            <h3 className="mt-4 text-lg font-semibold text-[#F5F6FA]">
              Authorize settlement only after successful verification.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#929BAA]">
              If a required check fails, the PR remains unmerged, or protected
              files diverge, settlement remains blocked.
            </p>
            <div className="mt-4 rounded-md border border-[#E9B65C]/25 bg-[#E9B65C]/10 p-3 font-mono text-[11px] text-[#E9B65C]">
              status: failed check → hold retained · settlement not authorized
            </div>
          </Reveal>

          {/* Feature 5 — Public evidence */}
          <Reveal
            delay={0.12}
            className="lg:col-span-4 rounded-lg border border-[#222936] bg-[#141821] p-6"
          >
            <span className="inline-flex items-center gap-2 rounded-md border border-[#6385FF]/25 bg-[#6385FF]/10 px-2.5 py-1 text-xs font-semibold text-[#9CB3FF]">
              <ReceiptText className="h-3.5 w-3.5 text-[#6385FF]" />
              05 · Public evidence
            </span>
            <h3 className="mt-4 text-lg font-semibold text-[#F5F6FA]">
              Generate receipts documenting the contribution and payment lifecycle.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#929BAA]">
              Shareable receipts list issue, PR, merge commit, CI checks,
              snapshot evaluation, and payment reference without sensitive keys.
            </p>
            <div className="mt-4 rounded-md border border-[#222936] bg-[#10141C] px-3 py-2.5 font-mono text-[11px] text-[#F5F6FA]">
              /receipt/rcpt-142 · verified & archived
            </div>
          </Reveal>

          {/* Feature 6 — Full-width Maintainer control */}
          <Reveal
            delay={0.14}
            className="lg:col-span-12 rounded-lg border border-[#222936] bg-[#141821] p-6 sm:p-7"
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 rounded-md border border-[#6385FF]/25 bg-[#6385FF]/10 px-2.5 py-1 text-xs font-semibold text-[#9CB3FF]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#6385FF]" />
                  06 · Maintainer control
                </span>
                <h3 className="mt-3 text-xl font-semibold text-[#F5F6FA]">
                  Maintain control over reward amounts, acceptance conditions and bounty policies.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#929BAA]">
                  Maintainers decide which workflows are mandatory, which
                  acceptance files are snapshot-protected, and when a bounty
                  deadline or cancellation policy applies.
                </p>
              </div>
              <div className="lg:col-span-5 grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="rounded-md border border-[#222936] bg-[#10141C] p-3.5">
                  <FileCode2 className="h-4 w-4 text-[#6385FF]" />
                  <div className="mt-2 font-semibold text-[#F5F6FA]">
                    Protected paths
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#929BAA]">
                    Explicitly chosen per bounty
                  </div>
                </div>
                <div className="rounded-md border border-[#222936] bg-[#10141C] p-3.5">
                  <SlidersHorizontal className="h-4 w-4 text-[#6385FF]" />
                  <div className="mt-2 font-semibold text-[#F5F6FA]">
                    Policy notes
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#929BAA]">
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
