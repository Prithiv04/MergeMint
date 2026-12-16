"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  KeyRound,
  RefreshCw,
  Shield,
  Users,
  Wallet,
} from "lucide-react";
import { Reveal } from "@/components/shared/MotionPrimitives";

const maintainerPoints = [
  "Fund issues before work begins.",
  "Set transparent acceptance requirements.",
  "Track claims and pull requests.",
  "Review verification results.",
  "Manage conditional reward settlement.",
];

const contributorPoints = [
  "Find funded opportunities.",
  "Claim issues with visible rewards.",
  "Work through familiar GitHub workflows.",
  "Follow verification progress.",
  "Access payment evidence.",
];

const fiberConcepts = [
  {
    title: "Payment channels",
    icon: GitBranch,
    text: "Peer-to-peer payment channels anchored to Nervos CKB route conditional invoice payments between nodes.",
  },
  {
    title: "Hold invoices",
    icon: KeyRound,
    text: "Fixed-amount invoices hold an incoming payment until the backend supplies the preimage or requests cancellation.",
  },
  {
    title: "Conditional settlement",
    icon: Shield,
    text: "Settlement is requested only when MergeMint's backend confirms merge, CI checks, and snapshot compliance.",
  },
  {
    title: "Invoice cancellation",
    icon: RefreshCw,
    text: "When configured failure or expiry conditions apply, the backend can request cancellation rather than releasing the preimage.",
  },
];

export function AudienceAndFiberSection() {
  const prefersReduced = useReducedMotion();

  return (
    <>
      {/* SECTION 11: Who uses MergeMint? */}
      <section className="border-t border-slate-200/80 bg-[#F3F5F8] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB]">
              Built for both sides of the PR
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-4xl">
              Who uses MergeMint?
            </h2>
            <p className="mt-3 text-sm text-[#64748B]">
              Explore both maintainer and contributor workflows inside the local
              demo workspace. (Public marketplace matching is not live in this
              demo.)
            </p>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* FOR MAINTAINERS */}
            <Reveal className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div>
                <div className="inline-flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-1 font-mono text-xs font-semibold text-blue-700">
                  <Shield className="h-3.5 w-3.5 text-[#2563EB]" />
                  FOR MAINTAINERS
                </div>
                <h3 className="mt-4 text-2xl font-semibold text-slate-900">
                  Attach clear rules and conditional funding to priority issues.
                </h3>
                <ul className="mt-5 space-y-3">
                  {maintainerPoints.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-sm text-slate-600"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-7 pt-5 border-t border-slate-200">
                <Link
                  href="/app/bounties/new"
                  className="group inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 hover:border-slate-300"
                >
                  <span>Create a bounty</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </Reveal>

            {/* FOR CONTRIBUTORS */}
            <Reveal
              delay={0.08}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <div>
                <div className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-xs font-semibold text-slate-700">
                  <Users className="h-3.5 w-3.5 text-[#2563EB]" />
                  FOR CONTRIBUTORS
                </div>
                <h3 className="mt-4 text-2xl font-semibold text-slate-900">
                  Build against explicit acceptance criteria and inspectable proof.
                </h3>
                <ul className="mt-5 space-y-3">
                  {contributorPoints.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-sm text-slate-600"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-7 pt-5 border-t border-slate-200">
                <Link
                  href="/app/bounties"
                  className="group inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                >
                  <span>Explore bounties</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* SECTION 12: Why Fiber? */}
      <section className="bg-[#FAFAFB] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <Reveal className="lg:col-span-5">
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB]">
                Payment-channel primitive
              </span>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-4xl">
                Why Nervos Fiber?
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#64748B]">
                Fiber hold invoices separate funding commitment from final
                payout. A fixed-amount invoice can be held while work proceeds,
                settled only when MergeMint&apos;s backend authorizes it, or
                cancelled when conditions fail.
              </p>

              {/* Compact animated payment lifecycle */}
              <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                  <span className="flex items-center gap-1.5">
                    <Wallet className="h-4 w-4 text-[#2563EB]" />
                    Hold-invoice lifecycle
                  </span>
                  <span className="font-mono text-[10px] text-[#64748B]">
                    Full-invoice state machine
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  {["Created", "Held", "Settle or Cancel"].map((label, i) => (
                    <React.Fragment key={label}>
                      <motion.span
                        animate={
                          prefersReduced
                            ? undefined
                            : { opacity: [0.75, 1, 0.75] }
                        }
                        transition={{
                          duration: 2.6,
                          repeat: Infinity,
                          delay: i * 0.4,
                        }}
                        className="rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-[#0F172A]"
                      >
                        {label}
                      </motion.span>
                      {i < 2 && <span className="text-[#2563EB]">→</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </Reveal>

            <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {fiberConcepts.map((concept, idx) => {
                const Icon = concept.icon;
                return (
                  <Reveal
                    key={concept.title}
                    delay={idx * 0.05}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="mt-3 text-base font-semibold text-[#0F172A]">
                      {concept.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
                      {concept.text}
                    </p>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
