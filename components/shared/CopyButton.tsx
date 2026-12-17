"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/cn";

export function CopyButton({
  value,
  label = "Copy",
  theme = "dark",
  className,
}: {
  value: string;
  label?: string;
  theme?: "light" | "dark";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors cursor-pointer",
        theme === "dark"
          ? "border-[#222936] bg-[#10141C] text-[#929BAA] hover:border-[#323C4F] hover:bg-[#181D27] hover:text-[#F5F6FA]"
          : "border-[#222936] bg-[#10141C] text-[#929BAA] hover:border-[#323C4F] hover:bg-[#181D27] hover:text-[#F5F6FA]",
        className
      )}
      aria-label={copied ? "Copied" : label}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#20C997]" />
          <span className="text-[#20C997]">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
