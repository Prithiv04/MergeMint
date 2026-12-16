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
  return (
    <span
      data-theme={theme}
      className={cn("inline-flex items-center gap-2.5 select-none", className)}
    >
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-900/10 bg-[#0F172A] shadow-2xs transition-colors">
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
        <span className="text-[16px] font-semibold tracking-tight text-[#0F172A]">
          Merge<span className="text-[#2563EB]">Mint</span>
        </span>
      )}
    </span>
  );
}
