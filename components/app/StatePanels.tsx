import React from "react";
import Link from "next/link";
import { AlertTriangle, type LucideIcon } from "lucide-react";

export function AppLoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-24 animate-pulse rounded-xl border border-white/[0.07] bg-[#141922]"
        />
      ))}
    </div>
  );
}

export function AppEmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  secondaryLabel,
  onSecondary,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#141922] p-8 sm:p-10 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.1] bg-[#191F2B] text-[#93C5FD]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-3.5 text-sm font-semibold text-[#F3F4F6]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#8B949E]">
        {description}
      </p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && actionHref && (
            <Link
              href={actionHref}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#3B82F6]"
            >
              {actionLabel}
            </Link>
          )}
          {actionLabel && onAction && !actionHref && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#3B82F6] cursor-pointer"
            >
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#191F2B] px-4 py-2 text-xs font-medium text-[#E5E7EB] transition-colors hover:border-white/[0.2] hover:bg-[#202736] cursor-pointer"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function AppErrorState({
  title = "Unable to reach backend service",
  description = "GitHub or Fiber RPC endpoints are not connected in this local demo workspace.",
  onRetry,
  retryLabel = "Retry",
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-500/25 bg-rose-500/[0.07] p-8 text-center"
    >
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-300">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="mt-3.5 text-sm font-semibold text-[#F3F4F6]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#9CA3AF]">
        {description}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 rounded-lg border border-white/[0.12] bg-[#191F2B] px-4 py-2 text-xs font-medium text-[#F3F4F6] transition-colors hover:border-[#3B82F6]/40 hover:bg-[#202736] cursor-pointer"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}
