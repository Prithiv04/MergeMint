"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Menu, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { MergeMintLogo } from "@/components/shared/MergeMintLogo";

const navLinks = [
  { id: "how-it-works", label: "How it works" },
  { id: "features", label: "Features" },
  { id: "verification", label: "Verification" },
  { id: "fiber", label: "Fiber" },
  { id: "faq", label: "FAQ" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>("how-it-works");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [oauthConfigured, setOauthConfigured] = useState(false);

  useEffect(() => {
    if (!signInOpen) return;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { oauthConfigured?: boolean } | null) => {
        if (data && typeof data.oauthConfigured === "boolean") {
          setOauthConfigured(data.oauthConfigured);
        }
      })
      .catch(() => { });
  }, [signInOpen]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const offsets = navLinks.map((link) => {
        const el = document.getElementById(link.id);
        if (!el) return { id: link.id, top: Infinity };
        return { id: link.id, top: Math.abs(el.getBoundingClientRect().top - 140) };
      });
      offsets.sort((a, b) => a.top - b.top);
      if (offsets[0] && offsets[0].top < 900) {
        setActiveId(offsets[0].id);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = (e: React.MouseEvent) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
    setMobileOpen(false);
  };

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 transition-all duration-300",
          scrolled
              ? "border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md"
              : "border-b border-transparent bg-white/80"
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            onClick={scrollToTop}
            className="flex items-center focus:outline-none"
            aria-label="MergeMint home"
          >
            <MergeMintLogo theme="light" />
          </a>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {navLinks.map((item) => {
              const active = activeId === item.id && scrolled;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setActiveId(item.id)}
                  className={cn(
                    "relative rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
                    active
                        ? "text-[#111827]"
                        : "text-[#667085] hover:text-[#111827]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="mm-nav-pill"
                      className="absolute inset-0 -z-10 rounded-md bg-[#F7F8FA] border border-[#E5E7EB]"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={() => setSignInOpen(true)}
              className="rounded-md border border-[#D0D5DD] bg-white px-3.5 py-1.5 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F7F8FA] cursor-pointer"
            >
              Sign in
            </button>
            <Link
              href="/app"
              className="group inline-flex items-center gap-1.5 rounded-md bg-[#6385FF] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#5173F0]"
            >
              <span>Launch app</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-[#111827] md:hidden cursor-pointer"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-[#E5E7EB] bg-[#F7F8FA] md:hidden"
            >
              <div className="flex flex-col gap-1 px-4 py-4">
                {navLinks.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-md px-3 py-2 text-sm font-medium text-[#111827] hover:bg-white"
                  >
                    {item.label}
                  </a>
                ))}
                  <div className="mt-3 flex flex-col gap-2 border-t border-[#E5E7EB] pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        setSignInOpen(true);
                      }}
                      className="rounded-md border border-[#D0D5DD] bg-white px-4 py-2 text-sm font-medium text-[#111827]"
                    >
                      Sign in
                    </button>
                    <Link
                      href="/app"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#6385FF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5173F0]"
                    >
                      <span>Launch app</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {signInOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 backdrop-blur-xs"
            onClick={() => setSignInOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                    <span className="inline-flex rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#667085]">
                      {oauthConfigured ? "GitHub OAuth" : "Demo Environment"}
                    </span>
                      <h3 className="mt-2 text-lg font-semibold text-[#111827]">
                        {oauthConfigured
                          ? "Sign in with GitHub"
                          : "GitHub OAuth is not connected"}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSignInOpen(false)}
                      className="rounded-md p-1 text-[#667085] hover:bg-[#F7F8FA] hover:text-[#111827] cursor-pointer"
                      aria-label="Close sign in dialog"
                    >
                      <X className="h-4 w-4" />
                    </button>
                </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#667085]">
                    {oauthConfigured
                      ? "Continue with your GitHub account to create or manage live bounties, or enter the workspace in demo mode."
                      : "This preview runs in local demo mode with sample maintainer and contributor data. No live GitHub account or Fiber wallet is required to explore the workspace."}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSignInOpen(false)}
                      className="rounded-md border border-[#D0D5DD] bg-white px-4 py-2 text-sm font-medium text-[#111827] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      Stay on overview
                    </button>
                    {oauthConfigured ? (
                      <a
                        href="/api/auth/github"
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#111827] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1F2937]"
                      >
                        <span>Continue with GitHub</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <Link
                        href="/app"
                        onClick={() => setSignInOpen(false)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#6385FF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5173F0]"
                      >
                        <span>Enter demo workspace</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </motion.div>
            </motion.div>
        )}
          </AnimatePresence>
    </>
      );
}
