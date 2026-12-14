import React from "react";
import { cn } from "@/lib/cn";
import { statusLabel, statusTone, type StatusTone } from "@/lib/status";
import type { BountyStatus } from "@/lib/types";

const darkToneClasses: Record<StatusTone, string> = {
  neutral: "border-white/10 bg-white/[0.04] text-[#A0ADA6]",
  mint: "border-[#91E7C0]/25 bg-[#91E7C0]/10 text-[#91E7C0]",
  emerald: "border-[#20B985]/35 bg-[#20B985]/15 text-[#91E7C0]",
  sand: "border-amber-300/25 bg-amber-300/10 text-amber-200",
  rose: "border-rose-400/25 bg-rose-400/10 text-rose-300",
};

const lightToneClasses: Record<StatusTone, string> = {
  neutral: "border-[#16231E]/12 bg-[#16231E]/[0.04] text-[#66766E]",
  mint: "border-[#15966F]/25 bg-[#E9F7EF] text-[#123B32]",
  emerald: "border-[#15966F]/30 bg-[#15966F]/12 text-[#123B32]",
  sand: "border-[#B8933A]/30 bg-[#E8DDBB]/45 text-[#5C4612]",
  rose: "border-rose-600/20 bg-rose-50 text-rose-800",
};

const dotClasses: Record<StatusTone, string> = {
  neutral: "bg-current opacity-60",
  mint: "bg-[#20B985]",
  emerald: "bg-[#20B985]",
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
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        theme === "dark" ? darkToneClasses[tone] : lightToneClasses[tone],
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dotClasses[tone])} />
      {statusLabel[status]}
    </span>
  );
}
