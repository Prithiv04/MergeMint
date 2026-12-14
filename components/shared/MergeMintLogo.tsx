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
            ? "border-[#91E7C0]/25 bg-gradient-to-br from-[#18241F] to-[#101917] shadow-[0_0_18px_-4px_rgba(32,185,133,0.45)]"
            : "border-[#15966F]/25 bg-gradient-to-br from-[#123B32] to-[#15966F] shadow-[0_4px_14px_-4px_rgba(21,150,111,0.45)]"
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
            stroke={isDark ? "#91E7C0" : "#B8F0D8"}
            strokeWidth="1.8"
          />
          <circle
            cx="7"
            cy="17.5"
            r="2.2"
            stroke={isDark ? "#91E7C0" : "#B8F0D8"}
            strokeWidth="1.8"
          />
          <path
            d="M7 8.7V15.3"
            stroke={isDark ? "#20B985" : "#E9F7EF"}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M7 11.8C10.5 11.8 11.2 12 13.6 12"
            stroke={isDark ? "#91E7C0" : "#FFFFFF"}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M17.2 8.2L20.8 12L17.2 15.8L13.6 12L17.2 8.2Z"
            fill={isDark ? "#20B985" : "#B8F0D8"}
            stroke={isDark ? "#91E7C0" : "#FFFFFF"}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact && (
        <span
          className={cn(
            "text-[17px] font-semibold tracking-tight",
            isDark ? "text-[#F2F7F3]" : "text-[#123B32]"
          )}
        >
          Merge<span className={isDark ? "text-[#20B985]" : "text-[#15966F]"}>Mint</span>
        </span>
      )}
    </span>
  );
}
