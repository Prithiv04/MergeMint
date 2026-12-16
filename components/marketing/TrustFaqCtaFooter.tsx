"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { faqItems } from "@/lib/faq";
import { MergeMintLogo } from "@/components/shared/MergeMintLogo";
import { Reveal } from "@/components/shared/MotionPrimitives";

const trustCards = [
  {
    title: "What GitHub evidence is checked",
    body: "Pull request merge status, target branch, merge commit SHA, named required CI check-runs, and SHA-256 digests of configured protected files.",
  },
  {
    title: "Who defines acceptance conditions",
    body: "The repository maintainer sets the reward, deadline, required workflows, and protected acceptance paths before work begins.",
  },
  {
    title: "How the backend authorizes settlement",
    body: "MergeMint's backend retains the payment preimage outside the node and releases it to authorize full-invoice settlement only after verification passes.",
  },
  {
    title: "What happens when conditions fail",
    body: "Settlement remains blocked. If configured failure or timeout rules apply, the backend can request invoice cancellation rather than settling.",
  },
  {
    title: "What public receipts demonstrate",
    body: "Receipts document the issue, PR, merge commit, CI check outcomes, snapshot match, and recorded payment state for transparent review.",
  },
  {
    title: "What parts depend on MergeMint's backend",
    body: "GitHub verification and preimage custody live in MergeMint's backend. Fiber provides the invoice & channel layer, not code verification.",
  },
];

export function TrustFaqCtaFooter() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <>
      {/* SECTION 13: Trust and transparency */}
      <section className="border-t border-slate-200/80 bg-[#F3F5F8] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB]">
              Trust architecture
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-4xl">
              Every reward should have evidence.
            </h2>
            <p className="mt-3 text-base text-[#64748B]">
              Clear boundaries matter. Here is exactly what MergeMint checks,
              what the backend controls, and what Fiber settles.
            </p>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {trustCards.map((card, i) => (
              <Reveal
                key={card.title}
                delay={i * 0.04}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB]">
                  <ShieldCheck className="h-4 w-4 text-[#059669]" />
                  <span>0{i + 1}</span>
                </div>
                <h3 className="mt-3 text-base font-semibold text-[#0F172A]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  {card.body}
                </p>
              </Reveal>
            ))}
          </div>

          {/* Explicit verification & payment limitations */}
          <Reveal
            delay={0.12}
            className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2"
          >
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                <ShieldCheck className="h-4 w-4 text-[#059669]" />
                <span>Verification boundaries</span>
              </div>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#64748B]">
                <li>
                  • MergeMint&apos;s backend evaluates GitHub PR merge state,
                  CI check-runs, and protected snapshot hashes — Fiber does not
                  inspect code or GitHub.
                </li>
                <li>
                  • Maintainers explicitly choose which files are snapshot-locked;
                  MergeMint is not an automated code reviewer.
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-amber-200/80 bg-white p-6 text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-amber-800">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <span>Payment & trust limitations</span>
              </div>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600">
                <li>
                  • Not fully trustless: MergeMint&apos;s backend retains the
                  payment preimage and authorizes settlement or cancellation.
                </li>
                <li>
                  • One Fiber hold invoice covers one fixed amount (no partial
                  settlement), and this demo has no live mainnet, instant
                  settlement, or automated refund guarantee.
                </li>
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      {/* SECTION 14: FAQ */}
      <section id="faq" className="bg-[#F8FAFC] py-20 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB]">
              Technical FAQ
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Questions & accurate answers
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Straightforward details on hold invoices, verification boundaries,
              and what is implemented in this demo.
            </p>
          </Reveal>

          <div className="mt-10 space-y-3">
            {faqItems.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.question}
                  className={cn(
                    "overflow-hidden rounded-xl border transition-colors",
                    isOpen
                      ? "border-blue-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-slate-900 sm:text-base">
                      {idx + 1}. {item.question}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-[#2563EB] transition-transform duration-200",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24 }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-slate-200/80 px-5 py-4 text-sm leading-relaxed text-slate-600">
                          {item.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 15: Final CTA */}
      <section className="bg-white px-4 py-16 sm:px-6 lg:px-8">
        <Reveal className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] px-6 py-12 text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-12 sm:py-14">
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                Turn open issues into funded opportunities.
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Give contributors a reason to build. Give maintainers confidence
                in what gets paid.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/app"
                className="group inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1D4ED8]"
              >
                <span>Start with MergeMint</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:border-slate-300"
              >
                Explore the workflow
              </a>
            </div>
          </div>
        </Reveal>
      </section>

      {/* SECTION 16: Footer */}
      <footer className="border-t border-slate-200 bg-[#F8FAFC] py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <MergeMintLogo theme="light" />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#64748B]">
              GitHub-native bounty funding and deterministic merge verification
              designed around Nervos Fiber hold invoices.
            </p>
            <p className="mt-3 font-mono text-xs text-[#64748B]">
              Local demo build · No live GitHub App or Fiber node connected.
            </p>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
              <li>
                <a href="#how-it-works" className="hover:text-[#0F172A]">
                  How it works
                </a>
              </li>
              <li>
                <a href="#verification" className="hover:text-[#0F172A]">
                  Verification
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-[#0F172A]">
                  FAQ
                </a>
              </li>
              <li>
                <Link href="/app" className="hover:text-[#0F172A]">
                  Demo workspace
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
              Ecosystem & References
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
              <li>
                <Link href="/app/verification" className="hover:text-[#0F172A]">
                  Documentation: Verification Centre
                </Link>
              </li>
              <li>
                <Link href="/receipt/rcpt-142" className="hover:text-[#0F172A]">
                  Sample public receipt (rcpt-142)
                </Link>
              </li>
              <li>
                <a
                  href="https://fiber.world"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                >
                  <span>Fiber Network (fiber.world)</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/nervosnetwork/fiber"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                >
                  <span>Fiber GitHub repository</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-10 flex max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-slate-200 px-4 pt-6 text-xs text-[#64748B] sm:px-6 lg:px-8">
          <span>MergeMint — Fund the issue. Verify the merge. Release the reward.</span>
          <span className="font-mono">Demo showcase · Illustrative fixtures</span>
        </div>
      </footer>
    </>
  );
}
