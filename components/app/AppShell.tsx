"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  FolderGit2,
  GitBranch,
  GitPullRequest,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/hooks/use-demo-store";
import { MergeMintLogo } from "@/components/shared/MergeMintLogo";
import { DemoBadge } from "@/components/shared/DemoBadge";

const navItems = [
  { href: "/app", label: "Overview", icon: LayoutDashboard },
  { href: "/app/bounties", label: "Bounties", icon: FolderGit2 },
  { href: "/app/discover", label: "Discover", icon: Compass },
  { href: "/app/contributions", label: "Contributions", icon: GitPullRequest },
  { href: "/app/verification", label: "Verification Centre", icon: ShieldCheck },
  { href: "/app/receipts", label: "Receipts", icon: ReceiptText },
  { href: "/app/history", label: "Activity", icon: Activity },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

function getPageMeta(pathname: string) {
  if (pathname === "/app") return { title: "Overview", crumb: "Workspace" };
  if (pathname === "/app/bounties/new")
    return { title: "Create Bounty", crumb: "Bounties / New" };
  if (pathname.startsWith("/app/bounties/"))
    return { title: "Bounty Detail", crumb: "Bounties / Detail" };
  if (pathname === "/app/bounties")
    return { title: "Bounties", crumb: "Workspace / Bounties" };
  if (pathname === "/app/discover")
    return { title: "Discover Issues", crumb: "Workspace / Discover" };
  if (pathname === "/app/contributions")
    return { title: "Contributions", crumb: "Workspace / Contributions" };
  if (pathname === "/app/verification")
    return { title: "Verification Centre", crumb: "Workspace / Verification" };
  if (pathname === "/app/receipts")
    return { title: "Receipts", crumb: "Workspace / Receipts" };
  if (pathname === "/app/history")
    return { title: "Activity History", crumb: "Workspace / Activity" };
  if (pathname === "/app/settings")
    return { title: "Settings", crumb: "Workspace / Settings" };
  return { title: "Workspace", crumb: "MergeMint" };
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_not_configured:
    "GitHub OAuth is not configured on this server. Set GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, and a 32+ character SESSION_SECRET in .env.local.",
  access_denied:
    "GitHub authorization was cancelled before granting repository access.",
  invalid_state:
    "GitHub OAuth state was missing or expired. Click Connect GitHub to start a fresh authorization.",
  oauth_failed:
    "GitHub OAuth authorization failed while completing sign-in. Verify your GitHub OAuth credentials and callback URL.",
};

function AuthQueryBanner({
  githubConnected,
  username,
  actionError,
  onClearActionError,
}: {
  githubConnected: boolean;
  username: string | null;
  actionError: string | null;
  onClearActionError: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const authErrorCode = searchParams.get("auth_error");
  const githubParam = searchParams.get("github");

  const dismissParams = () => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete("auth_error");
    next.delete("github");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  };

  const bannerError =
    actionError ||
    (authErrorCode
      ? AUTH_ERROR_MESSAGES[authErrorCode] ||
      "GitHub authentication could not be completed."
      : null);

  if (bannerError) {
    return (
      <div className="mb-5 flex items-start justify-between gap-3 rounded-lg border border-rose-500/25 bg-rose-500/[0.08] px-4 py-3 text-xs text-rose-200">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div>
            <span className="font-semibold">GitHub connection notice: </span>
            <span>{bannerError}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onClearActionError();
            if (authErrorCode) dismissParams();
          }}
          className="rounded-md p-1 text-rose-200/80 hover:bg-rose-500/15 hover:text-rose-100 cursor-pointer"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  if (githubParam === "connected" && githubConnected) {
    return (
      <div className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-[#10B981]/30 bg-[#10B981]/[0.08] px-4 py-3 text-xs text-[#D1FAE5]">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
          <span>
            <span className="font-semibold">GitHub Connected</span>
            {username ? ` as @${username}` : ""} with{" "}
            <code className="font-mono text-[#6EE7B7]">repo</code> scope.
          </span>
        </div>
        <button
          type="button"
          onClick={dismissParams}
          className="rounded-md p-1 text-[#A7F3D0]/80 hover:bg-[#10B981]/15 hover:text-white cursor-pointer"
          aria-label="Dismiss connected notice"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return null;
}

function getFiberStatusSummary(
  integrations: ReturnType<typeof useDemoStore>["integrations"],
  dataMode: "live" | "demo"
) {
  const fiber = integrations?.fiber;
  if (fiber?.state === "connected") {
    return {
      kind: "connected" as const,
      shortLabel: "Fiber: Testnet",
      sidebarLabel: "Connected",
      badgeClass: "border-[#10B981]/30 bg-[#10B981]/12 text-[#34D399]",
      dotClass: "bg-[#10B981]",
      textClass: "text-[#34D399]",
    };
  }
  if (fiber?.state === "disconnected") {
    const isError =
      fiber.detail?.toLowerCase().includes("unreachable") ||
      fiber.detail?.toLowerCase().includes("rejected") ||
      fiber.detail?.toLowerCase().includes("error");
    if (isError) {
      return {
        kind: "error" as const,
        shortLabel: "Fiber: RPC Error",
        sidebarLabel: "Error",
        badgeClass: "border-rose-500/25 bg-rose-500/10 text-rose-300",
        dotClass: "bg-rose-400",
        textClass: "text-rose-300",
      };
    }
    return {
      kind: "offline" as const,
      shortLabel: dataMode === "live" ? "Fiber: Offline" : "Fiber: Offline (Demo)",
      sidebarLabel: "Offline",
      badgeClass: "border-amber-400/25 bg-amber-400/10 text-amber-200",
      dotClass: "bg-amber-400",
      textClass: "text-amber-300",
    };
  }
  return {
    kind: "not_configured" as const,
    shortLabel: dataMode === "live" ? "Fiber: Not configured" : "Fiber: Demo mode",
    sidebarLabel: "Not configured",
    badgeClass: "border-white/[0.1] bg-white/[0.04] text-[#9CA3AF]",
    dotClass: "bg-[#8B949E]",
    textClass: "text-[#9CA3AF]",
  };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const {
    dataMode,
    setDataMode,
    integrations,
    authUser,
    githubConnected,
    oauthConfigured,
    disconnectGitHub,
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId,
    bounties,
    verifications,
    activity,
    settings,
    resetDemoData,
  } = useDemoStore();
  const [disconnectingGitHub, setDisconnectingGitHub] = useState(false);
  const [authActionError, setAuthActionError] = useState<string | null>(null);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const menusRef = useRef<HTMLDivElement | null>(null);

  const meta = useMemo(() => getPageMeta(pathname), [pathname]);
  const fiberSummary = useMemo(
    () => getFiberStatusSummary(integrations, dataMode),
    [integrations, dataMode]
  );

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (menusRef.current && !menusRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setUserOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setUserOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const navCounts = useMemo(
    () => ({
      "/app/bounties": bounties.length,
      "/app/verification": verifications.filter((v) => v.outcome === "in_progress")
        .length,
    }),
    [bounties.length, verifications]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchValue.trim();
    router.push(q ? `/app/bounties?q=${encodeURIComponent(q)}` : "/app/bounties");
  };

  const handleDisconnectGitHub = async () => {
    setDisconnectingGitHub(true);
    setAuthActionError(null);
    const result = await disconnectGitHub();
    if (!result.ok) {
      setAuthActionError(result.error ?? "Unable to disconnect GitHub.");
    }
    setUserOpen(false);
    setDisconnectingGitHub(false);
  };

  const renderSidebarBody = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col justify-between bg-[#0F131A] text-[#F3F4F6]">
        <div>
          {/* Brand + collapse toggle */}
          <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center focus:outline-none"
              title="Back to landing page"
            >
              <MergeMintLogo theme="dark" compact={isCollapsed} />
            </Link>
            {isMobile ? (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-[#8B949E] hover:bg-white/[0.06] hover:text-[#F3F4F6] cursor-pointer"
                aria-label="Close sidebar"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCollapsed((v) => !v)}
                className="rounded-lg p-1.5 text-[#8B949E] hover:bg-white/[0.06] hover:text-[#F3F4F6] cursor-pointer"
                aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {isCollapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Workspace selector */}
          {!isCollapsed && (
            <div className="border-b border-white/[0.08] p-3">
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#8B949E]">
                Workspace
              </label>
              <div className="relative mt-1.5">
                <select
                  value={activeWorkspace.id}
                  onChange={(e) => setActiveWorkspaceId(e.target.value)}
                  className="w-full appearance-none rounded-lg border border-white/[0.09] bg-[#141922] py-2 pr-8 pl-3 text-xs font-medium text-[#F3F4F6] focus:border-[#3B82F6] focus:outline-none cursor-pointer"
                  aria-label="Select workspace"
                >
                  {workspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-2.5 right-2.5 h-3.5 w-3.5 text-[#8B949E]" />
              </div>
            </div>
          )}

          {/* Primary Nav */}
          <nav className="space-y-1 p-3" aria-label="Workspace navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/app"
                  ? pathname === "/app"
                  : pathname.startsWith(item.href);
              const badgeCount =
                navCounts[item.href as keyof typeof navCounts] ?? 0;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  title={isCollapsed ? item.label : undefined}
                  className={cn(
                    "group relative flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors",
                    active
                      ? "border border-[#3B82F6]/25 bg-[#3B82F6]/12 text-[#93C5FD]"
                      : "border border-transparent text-[#8B949E] hover:bg-white/[0.04] hover:text-[#F3F4F6]",
                    isCollapsed && "justify-center px-2"
                  )}
                >
                  {active && !isCollapsed && !prefersReduced && (
                    <motion.span
                      layoutId="mm-sidebar-active-bar"
                      className="absolute top-2 bottom-2 left-0.5 w-0.5 rounded-full bg-[#3B82F6]"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    />
                  )}
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active
                          ? "text-[#60A5FA]"
                          : "text-[#8B949E] group-hover:text-[#F3F4F6]"
                      )}
                    />
                    {!isCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </span>
                  {!isCollapsed && badgeCount > 0 && (
                    <span
                      className={cn(
                        "rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums",
                        active
                          ? "bg-[#3B82F6]/20 text-[#93C5FD]"
                          : "bg-white/[0.05] text-[#8B949E]"
                      )}
                    >
                      {badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom status & profile */}
        <div className="border-t border-white/[0.08] p-3 space-y-2.5">
          {!isCollapsed ? (
            <div className="rounded-lg border border-white/[0.07] bg-[#141922] p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#8B949E]">Fiber network</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 font-mono text-[11px]",
                    fiberSummary.textClass
                  )}
                >
                  {fiberSummary.kind === "connected" ? (
                    <Wifi className="h-3 w-3" />
                  ) : (
                    <WifiOff className="h-3 w-3" />
                  )}
                  {fiberSummary.sidebarLabel}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8B949E]">GitHub OAuth</span>
                <span
                  className={cn(
                    "font-mono text-[11px]",
                    githubConnected ? "text-[#34D399]" : "text-[#8B949E]"
                  )}
                >
                  {githubConnected && authUser
                    ? `@${authUser.handle}`
                    : "Not connected"}
                </span>
              </div>
            </div>
          ) : (
            <div
              title={`Fiber: ${fiberSummary.sidebarLabel}`}
              className={cn("flex justify-center py-1", fiberSummary.textClass)}
            >
              {fiberSummary.kind === "connected" ? (
                <Wifi className="h-4 w-4" />
              ) : (
                <WifiOff className="h-4 w-4" />
              )}
            </div>
          )}

          <div
            className={cn(
              "flex items-center gap-2.5 rounded-lg border border-white/[0.07] bg-[#141922] p-2.5",
              isCollapsed && "justify-center"
            )}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-[#191F2B] font-mono text-xs font-semibold text-[#93C5FD]">
              {authUser ? authUser.handle.slice(0, 2).toUpperCase() : "EV"}
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium text-[#F3F4F6]">
                  {authUser ? authUser.name : settings.displayName}
                </div>
                <div className="truncate font-mono text-[10px] text-[#8B949E]">
                  {githubConnected && authUser
                    ? `@${authUser.handle} · GitHub`
                    : "@evance · Demo profile"}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#0A0D12] text-[#F3F4F6] selection:bg-[#3B82F6]/30 selection:text-white">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-white/[0.08] lg:block transition-all duration-200",
          collapsed ? "w-[74px]" : "w-64"
        )}
      >
        <div className="sticky top-0 h-screen">{renderSidebarBody(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -270 }}
              animate={{ x: 0 }}
              exit={{ x: -270 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 w-72 max-w-[85vw] border-r border-white/[0.08]"
            >
              {renderSidebarBody(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0A0D12]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.09] bg-[#141922] text-[#F3F4F6] lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="hidden items-center gap-1.5 font-mono text-[11px] text-[#8B949E] sm:flex">
                <span>MergeMint</span>
                <span>/</span>
                <span>{meta.crumb}</span>
              </div>
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-semibold tracking-tight text-[#F3F4F6] sm:text-lg">
                  {meta.title}
                </h1>
                {dataMode === "live" ? (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#34D399]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    LIVE · SQLITE
                  </span>
                ) : (
                  <DemoBadge label="DEMO MODE" theme="dark" />
                )}
                <button
                  type="button"
                  onClick={() =>
                    setDataMode(dataMode === "live" ? "demo" : "live")
                  }
                  className="hidden rounded-md border border-white/[0.1] bg-[#141922] px-2 py-0.5 font-mono text-[10px] text-[#9CA3AF] transition-colors hover:border-[#3B82F6]/40 hover:text-[#93C5FD] sm:inline-flex cursor-pointer"
                  title="Switch between real SQLite records and demo fixtures"
                >
                  {dataMode === "live" ? "View Demo" : "View Live"}
                </button>
              </div>
            </div>
          </div>

          <div ref={menusRef} className="flex items-center gap-2">
            {/* Search */}
            <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#8B949E]" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search bounties or issues..."
                className="h-9 w-52 rounded-lg border border-white/[0.09] bg-[#141922] pr-3 pl-8 text-xs text-[#F3F4F6] placeholder-[#8B949E] transition-colors focus:border-[#3B82F6] focus:outline-none lg:w-60"
              />
            </form>

            {/* Quick create */}
            <Link
              href="/app/bounties/new"
              className="hidden items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#3B82F6] sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New bounty</span>
            </Link>

            {/* GitHub OAuth Connect / Connected + Disconnect */}
            {githubConnected && authUser ? (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#141922] px-2.5 py-1.5 text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                <GitBranch className="h-3.5 w-3.5 text-[#34D399]" />
                <span className="font-medium text-[#E5E7EB]">
                  GitHub Connected
                </span>
                <span className="hidden font-mono text-[11px] text-[#93C5FD] md:inline">
                  @{authUser.handle}
                </span>
                <button
                  type="button"
                  disabled={disconnectingGitHub}
                  onClick={() => void handleDisconnectGitHub()}
                  className="ml-1 hidden rounded-md border border-white/[0.1] bg-[#191F2B] px-2 py-0.5 text-[11px] font-medium text-[#9CA3AF] transition-colors hover:border-rose-400/35 hover:text-rose-200 disabled:opacity-50 sm:inline-flex items-center gap-1 cursor-pointer"
                >
                  {disconnectingGitHub && (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  )}
                  <span>Disconnect GitHub</span>
                </button>
              </div>
            ) : (
              <a
                href="/api/auth/github"
                title={
                  oauthConfigured
                    ? "Authorize MergeMint with GitHub (repo scope)"
                    : "GitHub OAuth credentials are not configured yet"
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#141922] px-3 py-1.5 text-xs font-medium text-[#F3F4F6] transition-colors hover:border-[#3B82F6]/50 hover:text-[#93C5FD]"
              >
                <GitBranch className="h-3.5 w-3.5 text-[#60A5FA]" />
                <span>
                  {authUser ? "Reconnect GitHub" : "Connect GitHub"}
                </span>
              </a>
            )}

            {/* Network pill */}
            <span
              title={
                integrations?.fiber.detail ??
                "Fiber RPC status from backend /api/integrations/status"
              }
              className={cn(
                "hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] xl:inline-flex",
                fiberSummary.badgeClass
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", fiberSummary.dotClass)} />
              <span>{fiberSummary.shortLabel}</span>
            </span>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUserOpen(false);
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.09] bg-[#141922] text-[#8B949E] transition-colors hover:border-white/[0.18] hover:text-[#F3F4F6] cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {activity.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#3B82F6]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-white/[0.1] bg-[#141922] p-3 shadow-2xl z-40">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                    <span className="text-xs font-semibold text-[#F3F4F6]">
                      {dataMode === "live" ? "Live activity feed" : "Sample activity feed"}
                    </span>
                    {dataMode === "live" ? (
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#34D399]">
                        LIVE
                      </span>
                    ) : (
                      <DemoBadge label="DEMO" theme="dark" />
                    )}
                  </div>
                  <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                    {activity.length === 0 ? (
                      <p className="rounded-lg bg-[#0F131A] p-3 text-center text-xs text-[#8B949E]">
                        No notifications in this workspace.
                      </p>
                    ) : (
                      activity.slice(0, 4).map((ev) => (
                        <Link
                          key={ev.id}
                          href={
                            ev.bountyId
                              ? `/app/bounties/${ev.bountyId}`
                              : "/app/history"
                          }
                          onClick={() => setNotifOpen(false)}
                          className="block rounded-lg border border-transparent bg-[#0F131A] p-2.5 text-xs transition-colors hover:border-[#3B82F6]/35"
                        >
                          <div className="font-medium text-[#F3F4F6]">
                            {ev.title}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#8B949E]">
                            {ev.statusLabel}
                          </div>
                        </Link>
                      ))
                    )}
                  </div>
                  <Link
                    href="/app/history"
                    onClick={() => setNotifOpen(false)}
                    className="mt-2 block text-center text-xs font-medium text-[#60A5FA] hover:underline"
                  >
                    View full activity →
                  </Link>
                </div>
              )}
            </div>

            {/* User menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex h-9 items-center gap-2 rounded-lg border border-white/[0.09] bg-[#141922] px-2.5 text-xs font-medium text-[#F3F4F6] transition-colors hover:border-white/[0.18] cursor-pointer"
                aria-label="User menu"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#191F2B] font-mono text-[11px] font-semibold text-[#93C5FD]">
                  {authUser
                    ? authUser.handle.slice(0, 2).toUpperCase()
                    : "EV"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#8B949E]" />
              </button>

              {userOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-white/[0.1] bg-[#141922] p-2 shadow-2xl z-40">
                  <div className="border-b border-white/[0.08] px-2.5 py-2">
                    <div className="text-xs font-semibold text-[#F3F4F6]">
                      {authUser ? authUser.name : settings.displayName}
                    </div>
                    <div
                      className={cn(
                        "font-mono text-[11px]",
                        githubConnected ? "text-[#34D399]" : "text-[#8B949E]"
                      )}
                    >
                      {githubConnected && authUser
                        ? `GitHub Connected · @${authUser.handle}`
                        : authUser
                          ? `@${authUser.handle} · OAuth cookie missing`
                          : "Local demo profile"}
                    </div>
                  </div>
                  <div className="mt-1 space-y-1">
                    {githubConnected || authUser ? (
                      <button
                        type="button"
                        disabled={disconnectingGitHub}
                        onClick={() => void handleDisconnectGitHub()}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-rose-300 hover:bg-white/[0.05] disabled:opacity-50 cursor-pointer"
                      >
                        {disconnectingGitHub ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <LogOut className="h-3.5 w-3.5" />
                        )}
                        <span>Disconnect GitHub</span>
                      </button>
                    ) : (
                      <a
                        href="/api/auth/github"
                        onClick={() => setUserOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#60A5FA] hover:bg-white/[0.05]"
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                        <span>Connect GitHub</span>
                      </a>
                    )}
                    <Link
                      href="/app/settings"
                      onClick={() => setUserOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#9CA3AF] hover:bg-white/[0.05] hover:text-[#F3F4F6]"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      <span>Workspace settings</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        resetDemoData();
                        setUserOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[#9CA3AF] hover:bg-white/[0.05] hover:text-[#F3F4F6] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset demo fixtures</span>
                    </button>
                    <Link
                      href="/"
                      onClick={() => setUserOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#60A5FA] hover:bg-white/[0.05]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Back to marketing site</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Suspense fallback={null}>
            <AuthQueryBanner
              githubConnected={githubConnected}
              username={authUser?.handle ?? null}
              actionError={authActionError}
              onClearActionError={() => setAuthActionError(null)}
            />
          </Suspense>
          {children}
        </main>
      </div>
    </div>
  );
}
