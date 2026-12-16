import React from "react";
import { cn } from "@/lib/cn";
import { statusLabel, statusTone, type StatusTone } from "@/lib/status";
import type { BountyStatus } from "@/lib/types";

const darkToneClasses: Record<StatusTone, string> = {
  neutral: "border-white/[0.1] bg-white/[0.04] text-[#9CA3AF]",
  blue: "border-[#3B82F6]/30 bg-[#3B82F6]/12 text-[#93C5FD]",
  mint: "border-[#3B82F6]/30 bg-[#3B82F6]/12 text-[#93C5FD]",
  emerald: "border-[#10B981]/30 bg-[#10B981]/12 text-[#34D399]",
  sand: "border-amber-400/25 bg-amber-400/10 text-amber-200",
  rose: "border-rose-400/25 bg-rose-400/10 text-rose-300",
};

const lightToneClasses: Record<StatusTone, string> = {
  neutral: "border-slate-200 bg-slate-100 text-slate-600",
  blue: "border-blue-200 bg-blue-50 text-blue-700",
  mint: "border-blue-200 bg-blue-50 text-blue-700",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
  sand: "border-amber-200 bg-amber-50 text-amber-800",
  rose: "border-rose-200 bg-rose-50 text-rose-700",
};

const dotClasses: Record<StatusTone, string> = {
  neutral: "bg-current opacity-55",
  blue: "bg-[#3B82F6]",
  mint: "bg-[#3B82F6]",
  emerald: "bg-[#10B981]",
  sand: "bg-amber-400",
  rose: "bg-rose-400",
};

export function StatusBadge({
  status,
  theme = "dark",
  className,
}: {
  status: BountyStatus;
  theme?: "light" | "dark";
  className?: string;
}) {
  const tone = statusTone[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
        theme === "dark" ? darkToneClasses[tone] : lightToneClasses[tone],
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dotClasses[tone])} />
      {statusLabel[status]}
    </span>
  );
}
