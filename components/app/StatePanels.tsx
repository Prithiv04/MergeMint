import React from "react";
import Link from "next/link";
import { AlertTriangle, type LucideIcon } from "lucide-react";

export function AppLoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-24 animate-pulse rounded-lg border border-[#222936] bg-[#141821]"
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
    <div className="rounded-lg border border-[#222936] bg-[#141821] p-8 sm:p-10 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[#222936] bg-[#10141C] text-[#6385FF]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-3.5 text-sm font-semibold text-[#F5F6FA]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#929BAA]">
        {description}
      </p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && actionHref && (
            <Link
              href={actionHref}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#6385FF] px-4 py-2 text-xs font-semibold text-[#090B10] transition-colors hover:bg-[#7A98FF]"
            >
              {actionLabel}
            </Link>
          )}
          {actionLabel && onAction && !actionHref && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#6385FF] px-4 py-2 text-xs font-semibold text-[#090B10] transition-colors hover:bg-[#7A98FF] cursor-pointer"
            >
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#222936] bg-[#10141C] px-4 py-2 text-xs font-medium text-[#F5F6FA] transition-colors hover:border-[#323C4F] hover:bg-[#181D27] cursor-pointer"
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
      className="rounded-lg border border-[#F07878]/30 bg-[#141821] p-8 text-center"
    >
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[#F07878]/30 bg-[#F07878]/10 text-[#F07878]">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="mt-3.5 text-sm font-semibold text-[#F5F6FA]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#929BAA]">
        {description}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 rounded-md border border-[#222936] bg-[#10141C] px-4 py-2 text-xs font-medium text-[#F5F6FA] transition-colors hover:border-[#323C4F] hover:bg-[#181D27] cursor-pointer"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}
