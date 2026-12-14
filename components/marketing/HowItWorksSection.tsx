"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  CircleDollarSign,
  FilePlus2,
  GitPullRequest,
  ShieldCheck,
  UserCheck,
  Zap,
} from "lucide-react";
import { Reveal } from "@/components/shared/MotionPrimitives";

const steps = [
  {
    num: "01",
    title: "Create a bounty",
    description:
      "The maintainer selects a GitHub issue, defines the reward, deadline and acceptance requirements.",
    status: "Drafted",
    icon: FilePlus2,
    mockup: (
      <div className="space-y-1.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-[#123B32]">
          <span>issue: #142</span>
          <span className="rounded bg-[#E9F7EF] px-1.5 py-0.5 text-[10px]">
            $100.00
          </span>
        </div>
        <div className="text-[#66766E]">checks: unit-tests, e2e</div>
      </div>
    ),
  },
  {
    num: "02",
    title: "Fund through Fiber",
    description: "A Fiber hold invoice is created and funded.",
    status: "Held (fixed)",
    icon: CircleDollarSign,
    mockup: (
      <div className="space-y-1.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-[#123B32]">
          <span>inv-demo-142</span>
          <span className="text-[#15966F]">Hold active</span>
        </div>
        <div className="truncate text-[#66766E]">hash: 0x7f4a…2b3c</div>
      </div>
    ),
  },
  {
    num: "03",
    title: "Claim the issue",
    description: "A contributor claims the funded opportunity.",
    status: "Claimed",
    icon: UserCheck,
    mockup: (
      <div className="space-y-1.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-[#123B32]">
          <span>@sokafor</span>
          <span className="text-[#15966F]">Active claim</span>
        </div>
        <div className="text-[#66766E]">deadline: Dec 28</div>
      </div>
    ),
  },
  {
    num: "04",
    title: "Submit a pull request",
    description: "The contributor submits a PR linked to the original issue.",
    status: "PR #158",
    icon: GitPullRequest,
    mockup: (
      <div className="space-y-1.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-[#123B32]">
          <span>PR #158</span>
          <span className="rounded bg-[#E8DDBB]/60 px-1.5 py-0.5 text-[10px] text-[#5C4612]">
            Linked #142
          </span>
        </div>
        <div className="text-[#66766E]">head: 4c92e1b7</div>
      </div>
    ),
  },
  {
    num: "05",
    title: "Verify the contribution",
    description:
      "MergeMint evaluates merged status, required CI checks on the merge commit, and protected acceptance snapshot rules.",
    status: "3/3 Passed",
    icon: ShieldCheck,
    mockup: (
      <div className="space-y-1 font-mono text-[11px]">
        <div className="flex items-center gap-1.5 text-[#123B32]">
          <CheckCircle2 className="h-3 w-3 text-[#15966F]" />
          <span>PR merged · 9f3d41a8</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#123B32]">
          <CheckCircle2 className="h-3 w-3 text-[#15966F]" />
          <span>CI & snapshot matched</span>
        </div>
      </div>
    ),
  },
  {
    num: "06",
    title: "Settle the reward",
    description:
      "Successful verification authorizes invoice settlement through Fiber. Applicable cancellation conditions can lead to invoice cancellation.",
    status: "Authorized",
    icon: Zap,
    mockup: (
      <div className="space-y-1.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-[#123B32]">
          <span>preimage release</span>
          <span className="text-[#15966F]">Authorized</span>
        </div>
        <div className="text-[#66766E]">receipt: rcpt-142</div>
      </div>
    ),
  },
];

export function HowItWorksSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="how-it-works"
      className="border-t border-[#123B32]/10 bg-[#EEF6F0]/65 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#15966F]">
            Six-step lifecycle
          </span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#123B32] sm:text-4xl">
            From an open issue to a verified reward.
          </h2>
          <p className="mt-3 text-base text-[#66766E]">
            Each bounty advances through explicit GitHub and Fiber milestones so
            maintainers and contributors share one deterministic record.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.num}
                initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="group relative flex flex-col justify-between rounded-2xl border border-[#123B32]/12 bg-white p-5 shadow-[0_12px_32px_-20px_rgba(18,59,50,0.2)] transition-all hover:-translate-y-0.5 hover:border-[#15966F]/40"
              >
                {/* Connector indicator on desktop */}
                {idx % 3 !== 2 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 -right-3 hidden h-0.5 w-5 bg-gradient-to-r from-[#15966F]/50 to-[#B8F0D8] lg:block"
                  />
                )}

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9F7EF] text-[#15966F] border border-[#15966F]/20">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#15966F]">
                        {step.num}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#15966F]/20 bg-[#F8FAF8] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#123B32]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#15966F]" />
                      {step.status}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-semibold text-[#16231E]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#66766E]">
                    {step.description}
                  </p>
                </div>

                {/* Miniature UI mockup */}
                <div className="mt-5 rounded-xl border border-[#123B32]/10 bg-[#F8FAF8] p-3">
                  {step.mockup}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
