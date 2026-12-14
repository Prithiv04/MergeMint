"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  demoActivity,
  demoActivitySeries,
  demoBounties,
  demoPeople,
  demoReceipts,
  demoVerifications,
  demoWorkspaces,
} from "@/lib/demo-data";
import { DEMO_NOW } from "@/lib/format";
import {
  getIntegrationOverview,
  type IntegrationOverviewResponse,
} from "@/lib/integrations";
import type {
  ActivityEvent,
  ActivityPoint,
  Bounty,
  DemoSettings,
  Receipt,
  ReceiptBundle,
  VerificationRecord,
  Workspace,
} from "@/lib/types";

const STORAGE_KEY = "mergemint_demo_state_v1";
const MODE_STORAGE_KEY = "mergemint_data_mode_v1";

export type WorkspaceDataMode = "live" | "demo";

const defaultSettings: DemoSettings = {
  displayName: "Elena Vance (Demo)",
  reducedMotion: false,
  notifyFunding: true,
  notifyVerification: true,
  notifySettlement: true,
  policyNote:
    "Require merged PR, passing named CI checks on the merge commit, and exact SHA-256 match on protected acceptance paths.",
  workspaceId: "ws-all",
  fiberEndpoint: "",
};

export interface NewBountyInput {
  repo: string;
  issueNumber: number;
  issueTitle: string;
  issueUrl: string | null;
  issueBody: string;
  rewardCents: number;
  amountCkb?: string;
  amountShannons?: string;
  deadline: string;
  requireMerge: boolean;
  requiredChecks: string[];
  protectedPaths: string[];
  snapshotNote: string;
  maintainerNotes: string;
  mode: "draft" | "awaiting_funding";
}

interface PersistedState {
  bounties: Bounty[];
  verifications: VerificationRecord[];
  receipts: Receipt[];
  activity: ActivityEvent[];
  settings: DemoSettings;
}

export interface AuthUser {
  id: string;
  handle: string;
  name: string;
  avatarUrl: string | null;
}

function buildLiveActivitySeries(
  liveBounties: Bounty[],
  liveVerifications: VerificationRecord[]
): ActivityPoint[] {
  const now = Date.now();
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const labels = ["5w ago", "4w ago", "3w ago", "2w ago", "Last wk", "This wk"];
  const points: ActivityPoint[] = labels.map((week) => ({
    week,
    opened: 0,
    verified: 0,
    settled: 0,
  }));

  const bucketIndex = (iso: string | null | undefined): number => {
    if (!iso) return -1;
    const ts = Date.parse(iso);
    if (!Number.isFinite(ts)) return -1;
    const weeksAgo = Math.floor(Math.max(0, now - ts) / weekMs);
    if (weeksAgo > 5) return -1;
    return 5 - weeksAgo;
  };

  for (const b of liveBounties) {
    const idx = bucketIndex(b.createdAt);
    if (idx >= 0) points[idx].opened += 1;
    if (b.status === "settled") {
      const sIdx = bucketIndex(b.updatedAt);
      if (sIdx >= 0) points[sIdx].settled += 1;
    }
  }

  for (const v of liveVerifications) {
    if (v.outcome === "passed") {
      const idx = bucketIndex(v.timestamp);
      if (idx >= 0) points[idx].verified += 1;
    }
  }

  return points;
}

interface DemoStoreContextValue {
  hydrated: boolean;
  dataMode: WorkspaceDataMode;
  setDataMode: (mode: WorkspaceDataMode) => void;
  liveLoading: boolean;
  liveError: string | null;
  integrations: IntegrationOverviewResponse | null;
  authUser: AuthUser | null;
  githubConnected: boolean;
  oauthConfigured: boolean;
  disconnectGitHub: () => Promise<{ ok: boolean; error?: string }>;
  bounties: Bounty[];
  verifications: VerificationRecord[];
  receipts: Receipt[];
  activity: ActivityEvent[];
  activitySeries: ActivityPoint[];
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  settings: DemoSettings;
  setActiveWorkspaceId: (id: string) => void;
  updateSettings: (patch: Partial<DemoSettings>) => void;
  createLocalBounty: (input: NewBountyInput) => Bounty;
  claimDemoBounty: (bountyId: string) => void;
  refreshLiveData: () => Promise<void>;
  getBountyById: (id: string) => Bounty | undefined;
  getVerificationForBounty: (bountyId: string) => VerificationRecord | undefined;
  getReceiptBundle: (receiptId: string) => ReceiptBundle | undefined;
  clearDemoData: () => void;
  resetDemoData: () => void;
}

const DemoStoreContext = createContext<DemoStoreContextValue | null>(null);

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [dataMode, setDataModeState] = useState<WorkspaceDataMode>("demo");
  const modeChosenManuallyRef = useRef(false);

  const [integrations, setIntegrations] =
    useState<IntegrationOverviewResponse | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [githubConnected, setGithubConnected] = useState(false);
  const [oauthConfigured, setOauthConfigured] = useState(false);

  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveBounties, setLiveBounties] = useState<Bounty[]>([]);
  const [liveVerifications, setLiveVerifications] = useState<VerificationRecord[]>([]);
  const [liveReceipts, setLiveReceipts] = useState<Receipt[]>([]);
  const [liveActivity, setLiveActivity] = useState<ActivityEvent[]>([]);

  const [demoBountyList, setDemoBountyList] = useState<Bounty[]>(demoBounties);
  const [demoVerificationList, setDemoVerificationList] =
    useState<VerificationRecord[]>(demoVerifications);
  const [demoReceiptList, setDemoReceiptList] = useState<Receipt[]>(demoReceipts);
  const [demoActivityList, setDemoActivityList] =
    useState<ActivityEvent[]>(demoActivity);
  const [settings, setSettings] = useState<DemoSettings>(defaultSettings);

  const setDataMode = (mode: WorkspaceDataMode) => {
    modeChosenManuallyRef.current = true;
    setDataModeState(mode);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch {
      // ignore storage failures
    }
  };

  const refreshLiveData = async () => {
    setLiveLoading(true);
    setLiveError(null);
    try {
      const [statusOverview, authRes, bRes, vRes, rRes, hRes] =
        await Promise.all([
          getIntegrationOverview(),
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/bounties", { cache: "no-store" }),
          fetch("/api/verification", { cache: "no-store" }),
          fetch("/api/receipts", { cache: "no-store" }),
          fetch("/api/history", { cache: "no-store" }),
        ]);

      setIntegrations(statusOverview);

      if (authRes.ok) {
        const authJson = (await authRes.json()) as {
          authenticated?: boolean;
          githubConnected?: boolean;
          oauthConfigured?: boolean;
          user?: AuthUser | null;
        };
        setAuthUser(authJson.user ?? null);
        setGithubConnected(Boolean(authJson.githubConnected));
        setOauthConfigured(Boolean(authJson.oauthConfigured));

        // Automatically switch authenticated sessions to real SQLite mode unless user manually picked demo
        if (authJson.authenticated && !modeChosenManuallyRef.current) {
          setDataModeState("live");
        }
      }

      if (!bRes.ok || !vRes.ok || !rRes.ok || !hRes.ok) {
        setLiveError(
          "Failed to load live workspace data from the backend API. Demo fixtures remain separate."
        );
      } else {
        const [bJson, vJson, rJson, hJson] = await Promise.all([
          bRes.json() as Promise<{ bounties?: Bounty[] }>,
          vRes.json() as Promise<{ verifications?: VerificationRecord[] }>,
          rRes.json() as Promise<{ receipts?: Receipt[] }>,
          hRes.json() as Promise<{ activity?: ActivityEvent[] }>,
        ]);
        setLiveBounties(bJson.bounties ?? []);
        setLiveVerifications(vJson.verifications ?? []);
        setLiveReceipts(rJson.receipts ?? []);
        setLiveActivity(hJson.activity ?? []);
      }
    } catch {
      setLiveError(
        "Network error while querying live SQLite workspace endpoints."
      );
    } finally {
      setLiveLoading(false);
    }
  };

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const savedMode = window.localStorage.getItem(MODE_STORAGE_KEY);
        if (savedMode === "live" || savedMode === "demo") {
          modeChosenManuallyRef.current = true;
          setDataModeState(savedMode);
        }

        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          if (Array.isArray(parsed.bounties)) {
            setDemoBountyList(
              parsed.bounties.filter((b) => b.source !== "live")
            );
          }
          if (Array.isArray(parsed.verifications)) {
            setDemoVerificationList(
              parsed.verifications.filter((v) => v.source !== "live")
            );
          }
          if (Array.isArray(parsed.receipts)) {
            setDemoReceiptList(
              parsed.receipts.filter((r) => r.source !== "live")
            );
          }
          if (Array.isArray(parsed.activity)) {
            setDemoActivityList(
              parsed.activity.filter((a) => a.source !== "live")
            );
          }
          if (parsed.settings) {
            setSettings({ ...defaultSettings, ...parsed.settings });
          }
        }
      } catch {
        // Ignore malformed localStorage and keep clean fixture defaults.
      } finally {
        setHydrated(true);
        void refreshLiveData();
      }
    }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = {
        bounties: demoBountyList,
        verifications: demoVerificationList,
        receipts: demoReceiptList,
        activity: demoActivityList,
        settings,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in demo mode.
    }
  }, [
    hydrated,
    demoBountyList,
    demoVerificationList,
    demoReceiptList,
    demoActivityList,
    settings,
  ]);

  const liveWorkspaces = useMemo<Workspace[]>(() => {
    const repos = Array.from(new Set(liveBounties.map((b) => b.repo))).sort();
    return [
      { id: "ws-all", name: "All live repositories", repo: null },
      ...repos.map((repo) => ({
        id: `ws-live-${repo}`,
        name: repo,
        repo,
      })),
    ];
  }, [liveBounties]);

  const workspaces = dataMode === "live" ? liveWorkspaces : demoWorkspaces;

  const activeWorkspace = useMemo(() => {
    return (
      workspaces.find((w) => w.id === settings.workspaceId) ??
      workspaces[0] ?? { id: "ws-all", name: "All repositories", repo: null }
    );
  }, [workspaces, settings.workspaceId]);

  const setActiveWorkspaceId = (id: string) => {
    setSettings((prev) => ({ ...prev, workspaceId: id }));
  };

  const updateSettings = (patch: Partial<DemoSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const createLocalBounty = (input: NewBountyInput): Bounty => {
    const id = `bty-local-${Date.now().toString(36)}`;
    const now = new Date().toISOString();
    const isDraft = input.mode === "draft";

    const created: Bounty = {
      id,
      source: "demo",
      localDraft: true,
      repo: input.repo.trim(),
      issueNumber: input.issueNumber,
      issueTitle: input.issueTitle.trim(),
      issueUrl: input.issueUrl?.trim() || null,
      issueBody: input.issueBody.trim(),
      rewardCents: input.rewardCents,
      amountShannons: input.amountShannons,
      displayCkb: input.amountCkb,
      currency: input.amountShannons ? "CKB" : "USD_DEMO",
      deadline: input.deadline,
      status: isDraft ? "draft" : "awaiting_funding",
      maintainer: demoPeople.elena,
      contributor: null,
      createdAt: now,
      updatedAt: now,
      acceptance: {
        requireMerge: input.requireMerge,
        requiredChecks: input.requiredChecks,
        protectedPaths: input.protectedPaths,
        snapshotNote:
          input.snapshotNote.trim() ||
          "Local demo configuration — no live GitHub snapshot fetched.",
        maintainerNotes: input.maintainerNotes.trim(),
      },
      pullRequest: null,
      invoice: isDraft
        ? null
        : {
            id: `inv-local-${Date.now().toString(36)}`,
            paymentHash:
              "0x000000000000000000000000000000000000000000000000000000000000demo",
            amountCents: input.rewardCents,
            currencyNote: "Illustrative local demo invoice placeholder",
            state: "awaiting_funding",
            createdAt: now,
            expiresAt: input.deadline,
            fundingConfirmed: false,
            settlementObserved: false,
            note: "Created locally in demo mode. No real Fiber hold invoice was requested.",
          },
      verificationId: null,
      receiptId: null,
      timeline: {
        reached: ["created"],
        current: "created",
        terminal: null,
        terminalNote: null,
      },
      terminalConfirmed: false,
    };

    const event: ActivityEvent = {
      id: `act-${Date.now().toString(36)}`,
      source: "demo",
      at: now,
      category: "bounty",
      title: `Local demo bounty created for #${created.issueNumber}`,
      detail: `${created.repo} · Saved locally as ${isDraft ? "Draft" : "Awaiting funding"} (demo).`,
      bountyId: created.id,
      statusLabel: isDraft ? "Draft" : "Awaiting funding",
    };

    setDemoBountyList((prev) => [created, ...prev]);
    setDemoActivityList((prev) => [event, ...prev]);
    return created;
  };

  const claimDemoBounty = (bountyId: string) => {
    const now = DEMO_NOW;
    setDemoBountyList((prev) =>
      prev.map((b) => {
        if (b.id !== bountyId || b.status !== "funded") return b;
        return {
          ...b,
          status: "claimed",
          contributor: demoPeople.sara,
          updatedAt: now,
          timeline: {
            ...b.timeline,
            reached: ["created", "funded", "claimed"],
            current: "claimed",
          },
        };
      })
    );
    setDemoActivityList((prev) => [
      {
        id: `act-claim-${Date.now().toString(36)}`,
        source: "demo",
        at: new Date().toISOString(),
        category: "bounty",
        title: "Sample issue claimed locally",
        detail: `Demo contributor @sokafor claimed ${bountyId}.`,
        bountyId,
        statusLabel: "Claimed (demo)",
      },
      ...prev,
    ]);
  };

  const liveActivitySeries = useMemo(
    () => buildLiveActivitySeries(liveBounties, liveVerifications),
    [liveBounties, liveVerifications]
  );

  // Strictly separated active mode collections — never mix demo & live records
  const bounties = dataMode === "live" ? liveBounties : demoBountyList;
  const verifications =
    dataMode === "live" ? liveVerifications : demoVerificationList;
  const receipts = dataMode === "live" ? liveReceipts : demoReceiptList;
  const activity = dataMode === "live" ? liveActivityListOrEmpty(liveActivity) : demoActivityList;
  const activitySeries =
    dataMode === "live" ? liveActivitySeries : demoActivitySeries;

  // Direct entity lookups inspect active mode first, then deep-linked ID by source
  const getBountyById = (id: string) =>
    bounties.find((b) => b.id === id) ??
    liveBounties.find((b) => b.id === id) ??
    demoBountyList.find((b) => b.id === id);

  const getVerificationForBounty = (bountyId: string) =>
    verifications.find((v) => v.bountyId === bountyId) ??
    liveVerifications.find((v) => v.bountyId === bountyId) ??
    demoVerificationList.find((v) => v.bountyId === bountyId);

  const getReceiptBundle = (receiptId: string): ReceiptBundle | undefined => {
    const allReceipts = [...receipts, ...liveReceipts, ...demoReceiptList];
    const allBounties = [...bounties, ...liveBounties, ...demoBountyList];
    const allVers = [
      ...verifications,
      ...liveVerifications,
      ...demoVerificationList,
    ];
    const receipt = allReceipts.find((r) => r.id === receiptId);
    if (!receipt) return undefined;
    const bounty = allBounties.find(
      (b) => b.id === receipt.bountyId && b.source === receipt.source
    );
    if (!bounty) return undefined;
    const verification = receipt.verificationId
      ? allVers.find((v) => v.id === receipt.verificationId) ?? null
      : null;
    return { receipt, bounty, verification };
  };

  const clearDemoData = () => {
    setDemoBountyList([]);
    setDemoVerificationList([]);
    setDemoReceiptList([]);
    setDemoActivityList([]);
  };

  const resetDemoData = () => {
    setDemoBountyList(demoBounties);
    setDemoVerificationList(demoVerifications);
    setDemoReceiptList(demoReceipts);
    setDemoActivityList(demoActivity);
    setSettings(defaultSettings);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const disconnectGitHub = async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    try {
      const res = await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
      });
      if (!res.ok) {
        return {
          ok: false,
          error: `Disconnect failed (HTTP ${res.status}).`,
        };
      }
      setAuthUser(null);
      setGithubConnected(false);
      await refreshLiveData();
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: "Network error while disconnecting GitHub.",
      };
    }
  };

  return (
    <DemoStoreContext.Provider
      value={{
        hydrated,
        dataMode,
        setDataMode,
        liveLoading,
        liveError,
        integrations,
        authUser,
        githubConnected,
        oauthConfigured,
        disconnectGitHub,
        bounties,
        verifications,
        receipts,
        activity,
        activitySeries,
        workspaces,
        activeWorkspace,
        settings,
        setActiveWorkspaceId,
        updateSettings,
        createLocalBounty,
        claimDemoBounty,
        refreshLiveData,
        getBountyById,
        getVerificationForBounty,
        getReceiptBundle,
        clearDemoData,
        resetDemoData,
      }}
    >
      {children}
    </DemoStoreContext.Provider>
  );
}

function liveActivityListOrEmpty(list: ActivityEvent[]): ActivityEvent[] {
  return list;
}

export function useDemoStore() {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error("useDemoStore must be used within DemoStoreProvider");
  }
  return ctx;
}
