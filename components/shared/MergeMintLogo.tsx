"use client";

import React from "react";
import { cn } from "@/lib/cn";

interface MergeMintLogoProps {
  theme?: "light" | "dark";
  compact?: boolean;
  className?: string;
}

export function MergeMintLogo({
  theme = "light",
  compact = false,
  className,
}: MergeMintLogoProps) {
  const isDark = theme === "dark";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
          isDark
            ? "border-white/[0.12] bg-[#141922]"
            : "border-slate-800/15 bg-[#0F172A]"
        )}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-white"
        >
          {/* Merge branch + diamond mint node */}
          <circle
            cx="7"
            cy="6.5"
            r="2.2"
            stroke="#93C5FD"
            strokeWidth="1.8"
          />
          <circle
            cx="7"
            cy="17.5"
            r="2.2"
            stroke="#93C5FD"
            strokeWidth="1.8"
          />
          <path
            d="M7 8.7V15.3"
            stroke="#CBD5E1"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M7 11.8C10.5 11.8 11.2 12 13.6 12"
            stroke="#E2E8F0"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M17.2 8.2L20.8 12L17.2 15.8L13.6 12L17.2 8.2Z"
            fill="#10B981"
            stroke="#34D399"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact && (
        <span
          className={cn(
            "text-[16px] font-semibold tracking-tight",
            isDark ? "text-[#F3F4F6]" : "text-[#0F172A]"
          )}
        >
          Merge<span className={isDark ? "text-[#93C5FD]" : "text-[#2563EB]"}>Mint</span>
        </span>
      )}
    </span>
  );
}
