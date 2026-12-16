import React from "react";
import { cn } from "@/lib/cn";

export function DemoBadge({
  label = "DEMO DATA",
  theme = "light",
  className,
}: {
  label?: string;
  theme?: "light" | "dark";
  className?: string;
}) {
  return (
    <span
      title="Illustrative sample data. Not connected to live GitHub webhooks or a Fiber node."
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider whitespace-nowrap",
        theme === "dark"
          ? "border-slate-200 bg-slate-100 text-slate-600"
          : "border-slate-200 bg-slate-100 text-slate-600",
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      {label}
    </span>
  );
}
