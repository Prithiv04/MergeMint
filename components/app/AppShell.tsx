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
  LogOut,
  Menu,
  Plus,
  ReceiptText,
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
        <div className="mb-5 flex items-start justify-between gap-3 rounded-lg border border-[#F07878]/30 bg-[#F07878]/10 px-4 py-3 text-xs text-[#F5F6FA]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F07878]" />
            <div>
              <span className="font-semibold text-[#F07878]">GitHub connection notice: </span>
              <span className="text-[#F5F6FA]/90">{bannerError}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onClearActionError();
              if (authErrorCode) dismissParams();
            }}
            className="rounded-md p-1 text-[#F07878]/80 hover:bg-[#F07878]/15 hover:text-[#F07878] cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        );
  }

        if (githubParam === "connected" && githubConnected) {
    return (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-[#20C997]/25 bg-[#20C997]/10 px-4 py-3 text-xs text-[#F5F6FA]">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#20C997]" />
              <span>
                <span className="font-semibold text-[#20C997]">GitHub Connected</span>
                {username ? ` as @${username}` : ""} with{" "}
                <code className="font-mono font-medium text-[#20C997]">repo</code> scope.
              </span>
            </div>
            <button
              type="button"
              onClick={dismissParams}
              className="rounded-md p-1 text-[#20C997]/80 hover:bg-[#20C997]/15 hover:text-[#20C997] cursor-pointer"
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
  integrations: ReturnType<typeof useDemoStore>["integrations"]
) {
  const fiber = integrations?.fiber;
  if (fiber?.state === "connected") {
    return {
      kind: "connected" as const,
      sidebarLabel: "Connected",
      textClass: "text-[#20C997]",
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
        sidebarLabel: "Error",
        textClass: "text-[#F07878]",
      };
    }
    return {
      kind: "offline" as const,
      sidebarLabel: "Offline",
      textClass: "text-[#E9B65C]",
    };
  }
  return {
    kind: "not_configured" as const,
    sidebarLabel: "Not configured",
    textClass: "text-[#929BAA]",
  };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const {
    integrations,
    authUser,
    githubConnected,
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId,
    bounties,
    verifications,
    activity,
    settings,
  } = useDemoStore();
  const [authActionError, setAuthActionError] = useState<string | null>(null);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const menusRef = useRef<HTMLDivElement | null>(null);

  const meta = useMemo(() => getPageMeta(pathname), [pathname]);
  const fiberSummary = useMemo(
    () => getFiberStatusSummary(integrations),
    [integrations]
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

  const renderSidebarBody = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;
            return (
              <div className="flex h-full flex-col justify-between bg-[#10141C] text-[#F5F6FA]">
                <div>
                  {/* Brand + collapse toggle */}
                    <div className="flex h-16 items-center justify-between border-b border-[#222936] px-4">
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
                          className="rounded-md p-1.5 text-[#929BAA] hover:bg-[#181D27] hover:text-[#F5F6FA] cursor-pointer"
                          aria-label="Close sidebar"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCollapsed((v) => !v)}
                          className="rounded-md p-1.5 text-[#929BAA] hover:bg-[#181D27] hover:text-[#F5F6FA] cursor-pointer"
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
                          <div className="border-b border-[#222936] p-3">
                            <label className="block font-mono text-[10px] font-medium uppercase tracking-wider text-[#929BAA]">
                              Workspace
                            </label>
                            <div className="relative mt-1.5">
                              <select
                                value={activeWorkspace.id}
                                onChange={(e) => setActiveWorkspaceId(e.target.value)}
                                className="w-full appearance-none rounded-md border border-[#222936] bg-[#141821] py-2 pr-8 pl-3 text-xs font-medium text-[#F5F6FA] focus:border-[#6385FF] focus:outline-none cursor-pointer"
                                aria-label="Select workspace"
                              >
                                {workspaces.map((ws) => (
                                  <option key={ws.id} value={ws.id}>
                                    {ws.name}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="pointer-events-none absolute top-2.5 right-2.5 h-3.5 w-3.5 text-[#929BAA]" />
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
                                    "group relative flex items-center justify-between gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                                    active
                      ? "border border-[#6385FF]/30 bg-[#141821] text-[#F5F6FA]"
                                    : "border border-transparent text-[#929BAA] hover:bg-[#141821]/70 hover:text-[#F5F6FA]",
                                    isCollapsed && "justify-center px-2"
                  )
                            }
                >
                              { active && !isCollapsed && !prefersReduced && (
                                <motion.span
                                  layoutId="mm-sidebar-active-bar"
                                  className="absolute top-2 bottom-2 left-0.5 w-0.5 rounded-full bg-[#6385FF]"
                                  transition={{ type: "spring", stiffness: 360, damping: 30 }}
                                />
                              )}
                            <span className="flex items-center gap-3 min-w-0">
                              <Icon
                                className={cn(
                                  "h-4 w-4 shrink-0",
                                  active
                                      ? "text-[#6385FF]"
                                      : "text-[#929BAA] group-hover:text-[#F5F6FA]"
                                )}
                              />
                              {!isCollapsed && (
                                <span className="truncate">{item.label}</span>
                              )}
                            </span>
                            {!isCollapsed && badgeCount > 0 && (
                              <span
                                className={cn(
                                  "rounded px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums",
                                  active
                                      ? "bg-[#6385FF]/15 text-[#9CB3FF]"
                                      : "bg-[#181D27] text-[#929BAA]"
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
        <div className="border-t border-[#222936] p-3 space-y-2.5">
          {!isCollapsed ? (
            <Link
              href="/app/settings"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg border border-[#222936] bg-[#141821] p-3 space-y-2 text-xs transition-colors hover:border-[#323C4F]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[#929BAA]">Fiber network</span>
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
                <span className="text-[#929BAA]">GitHub</span>
                <span
                  className={cn(
                    "font-mono text-[11px]",
                    githubConnected ? "font-medium text-[#20C997]" : "text-[#929BAA]"
                  )}
                >
                  {githubConnected && authUser ? `@${authUser.handle}` : "Disconnected"}
                </span>
              </div>
            </Link>
          ) : (
            <Link
              href="/app/settings"
              title={`Fiber: ${fiberSummary.sidebarLabel}`}
              className={cn("flex justify-center py-1", fiberSummary.textClass)}
            >
              {fiberSummary.kind === "connected" ? (
                <Wifi className="h-4 w-4" />
              ) : (
                <WifiOff className="h-4 w-4" />
              )}
            </Link>
          )}

          <div
            className={cn(
              "flex items-center gap-2.5 rounded-lg border border-[#222936] bg-[#141821] p-2.5",
              isCollapsed && "justify-center"
            )}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#222936] bg-[#181D27] font-mono text-xs font-semibold text-[#F5F6FA]">
              {authUser ? authUser.handle.slice(0, 2).toUpperCase() : "MM"}
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium text-[#F5F6FA]">
                  {authUser ? authUser.name : settings.displayName}
                </div>
                <div className="truncate font-mono text-[10px] text-[#929BAA]">
                  {githubConnected && authUser
                    ? `@${authUser.handle}`
                    : "GitHub disconnected"}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
                              );
  };

                              return (
                                <div className="flex min-h-screen bg-[#090B10] text-[#F5F6FA] selection:bg-[#6385FF]/30 selection:text-[#F5F6FA]">
                                  {/* Desktop Sidebar */}
                                  <aside
                                    className={cn(
                                      "hidden shrink-0 border-r border-[#222936] lg:block transition-all duration-200",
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
                                          className="fixed inset-0 bg-[#090B10]/80 backdrop-blur-xs"
                                        />
                                        <motion.aside
                                          initial={{ x: -270 }}
                                          animate={{ x: 0 }}
                                          exit={{ x: -270 }}
                                          transition={{ duration: 0.2 }}
                                          className="relative z-10 w-72 max-w-[85vw] border-r border-[#222936]"
                                        >
                                          {renderSidebarBody(true)}
                                        </motion.aside>
                                      </div>
                                    )}
                                  </AnimatePresence>

                                  {/* Main Column */}
                                  <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#222936] bg-[#090B10]/95 px-4 backdrop-blur-md sm:px-6">
          {/* Left: page title & breadcrumb */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#222936] bg-[#141821] text-[#F5F6FA] hover:bg-[#181D27] lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="hidden items-center gap-1.5 font-mono text-[11px] text-[#929BAA] sm:flex">
                <span>MergeMint</span>
                <span>/</span>
                <span className="truncate">{meta.crumb}</span>
              </div>
              <h1 className="truncate text-base font-semibold tracking-tight text-[#F5F6FA] sm:text-lg">
                {meta.title}
              </h1>
            </div>
          </div>

          {/* Center: compact global search */}
          <div className="hidden md:flex md:flex-1 md:justify-center">
            <form onSubmit={handleSearchSubmit} className="relative w-full max-w-xs lg:max-w-sm">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#929BAA]" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search bounties or issues..."
                className="h-9 w-full rounded-md border border-[#222936] bg-[#10141C] pr-3 pl-8 text-xs text-[#F5F6FA] placeholder-[#929BAA]/70 transition-colors focus:border-[#6385FF] focus:bg-[#141821] focus:outline-none"
              />
            </form>
          </div>

          {/* Right: New Bounty, Notifications, Profile menu */}
          <div ref={menusRef} className="flex flex-1 items-center justify-end gap-2.5">
            <Link
              href="/app/bounties/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#6385FF] px-3.5 text-xs font-semibold text-[#090B10] transition-colors hover:bg-[#7A98FF] shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Bounty</span>
              <span className="sm:hidden">New</span>
            </Link>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUserOpen(false);
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-md border border-[#222936] bg-[#141821] text-[#929BAA] transition-colors hover:border-[#323C4F] hover:bg-[#181D27] hover:text-[#F5F6FA] cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {activity.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#6385FF]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-lg border border-[#222936] bg-[#141821] p-3 shadow-2xl z-40">
                  <div className="flex items-center justify-between border-b border-[#222936] pb-2">
                    <span className="text-xs font-semibold text-[#F5F6FA]">
                      Recent activity
                    </span>
                    <span className="font-mono text-[10px] text-[#929BAA]">
                      {activity.length} events
                    </span>
                  </div>
                  <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                    {activity.length === 0 ? (
                      <p className="rounded-md bg-[#10141C] p-3 text-center text-xs text-[#929BAA]">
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
                          className="block rounded-md border border-[#222936] bg-[#10141C] p-2.5 text-xs transition-colors hover:border-[#6385FF]/40 hover:bg-[#181D27]"
                        >
                          <div className="font-medium text-[#F5F6FA]">
                            {ev.title}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#929BAA]">
                            {ev.statusLabel}
                          </div>
                        </Link>
                      ))
                    )}
                  </div>
                  <Link
                    href="/app/history"
                    onClick={() => setNotifOpen(false)}
                    className="mt-2 block text-center text-xs font-medium text-[#6385FF] hover:underline"
                  >
                    View all activity →
                  </Link>
                </div>
              )}
            </div>

            {/* Profile menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex h-9 items-center gap-2 rounded-md border border-[#222936] bg-[#141821] px-2.5 text-xs font-medium text-[#F5F6FA] transition-colors hover:border-[#323C4F] hover:bg-[#181D27] cursor-pointer"
                aria-label="Profile menu"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded bg-[#181D27] font-mono text-[11px] font-semibold text-[#F5F6FA]">
                  {authUser ? authUser.handle.slice(0, 2).toUpperCase() : "MM"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#929BAA]" />
              </button>

              {userOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-lg border border-[#222936] bg-[#141821] p-2 shadow-2xl z-40">
                  <div className="border-b border-[#222936] px-2.5 py-2">
                    <div className="truncate text-xs font-semibold text-[#F5F6FA]">
                      {authUser ? authUser.name : settings.displayName}
                    </div>
                    <div
                      className={cn(
                        "mt-0.5 font-mono text-[11px]",
                        githubConnected ? "text-[#20C997]" : "text-[#929BAA]"
                      )}
                    >
                      {githubConnected && authUser
                        ? `@${authUser.handle} · GitHub Connected`
                        : authUser
                          ? `@${authUser.handle} · Disconnected`
                          : "GitHub not connected"}
                    </div>
                  </div>
                  <div className="mt-1 space-y-1">
                    {!githubConnected && (
                      <a
                        href="/api/auth/github"
                        onClick={() => setUserOpen(false)}
                        className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs text-[#6385FF] hover:bg-[#6385FF]/10"
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                        <span>Connect GitHub</span>
                      </a>
                    )}
                    <Link
                      href="/app/settings"
                      onClick={() => setUserOpen(false)}
                      className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs text-[#929BAA] hover:bg-[#181D27] hover:text-[#F5F6FA]"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      <span>Integration & settings</span>
                    </Link>
                    <Link
                      href="/"
                      onClick={() => setUserOpen(false)}
                      className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs text-[#929BAA] hover:bg-[#181D27] hover:text-[#F5F6FA]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Landing page</span>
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
