"use client";

import React from "react";
import { cn } from "@/lib/cn";

interface MergeMintLogoProps {
  theme?: "light" | "dark";
  compact?: boolean;
  className?: string;
}

export function MergeMintLogo({
  theme = "dark",
  compact = false,
  className,
}: MergeMintLogoProps) {
  const isLight = theme === "light";
  return (
    <span
      data-theme={theme}
      className={cn("inline-flex items-center gap-2.5 select-none", className)}
    >
      <span
        className={cn(
          "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
          isLight
            ? "border-[#E5E7EB] bg-[#111827] shadow-2xs"
            : "border-[#222936] bg-[#141821]"
        )}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-[#F5F6FA]"
        >
          {/* Merge branch + diamond mint node */}
          <circle
            cx="7"
            cy="6.5"
            r="2.2"
            stroke="#6385FF"
            strokeWidth="1.8"
          />
          <circle
            cx="7"
            cy="17.5"
            r="2.2"
            stroke="#6385FF"
            strokeWidth="1.8"
          />
          <path
            d="M7 8.7V15.3"
            stroke="#929BAA"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M7 11.8C10.5 11.8 11.2 12 13.6 12"
            stroke="#F5F6FA"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M17.2 8.2L20.8 12L17.2 15.8L13.6 12L17.2 8.2Z"
            fill="#20C997"
            stroke="#20C997"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact && (
        <span
          className={cn(
            "text-[16px] font-semibold tracking-tight",
            isLight ? "text-[#111827]" : "text-[#F5F6FA]"
          )}
        >
          Merge<span className="text-[#6385FF]">Mint</span>
        </span>
      )}
    </span>
  );
}
