"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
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

interface DemoStoreContextValue {
  hydrated: boolean;
  integrations: IntegrationOverviewResponse | null;
  authUser: AuthUser | null;
  oauthConfigured: boolean;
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
  const [integrations, setIntegrations] =
    useState<IntegrationOverviewResponse | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [oauthConfigured, setOauthConfigured] = useState(false);
  const [bounties, setBounties] = useState<Bounty[]>(demoBounties);
  const [verifications, setVerifications] = useState<VerificationRecord[]>(demoVerifications);
  const [receipts, setReceipts] = useState<Receipt[]>(demoReceipts);
  const [activity, setActivity] = useState<ActivityEvent[]>(demoActivity);
  const [settings, setSettings] = useState<DemoSettings>(defaultSettings);

  const mergeById = <T extends { id: string }>(live: T[], current: T[]) => {
    const liveIds = new Set(live.map((x) => x.id));
    return [...live, ...current.filter((x) => !liveIds.has(x.id))];
  };

  const refreshLiveData = async () => {
    try {
      const [statusOverview, authRes, bRes, vRes, rRes, hRes] =
        await Promise.all([
          getIntegrationOverview(),
          fetch("/api/auth/me", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch("/api/bounties", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch("/api/verification", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch("/api/receipts", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch("/api/history", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ]);

      setIntegrations(statusOverview);
      if (authRes) {
        setAuthUser(authRes.user ?? null);
        setOauthConfigured(Boolean(authRes.oauthConfigured));
      }
      if (bRes?.bounties?.length) {
        setBounties((prev) => mergeById(bRes.bounties as Bounty[], prev));
      }
      if (vRes?.verifications?.length) {
        setVerifications((prev) =>
          mergeById(vRes.verifications as VerificationRecord[], prev)
        );
      }
      if (rRes?.receipts?.length) {
        setReceipts((prev) => mergeById(rRes.receipts as Receipt[], prev));
      }
      if (hRes?.activity?.length) {
        setActivity((prev) => mergeById(hRes.activity as ActivityEvent[], prev));
      }
    } catch {
      // Non-fatal in demo mode
    }
  };

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          if (Array.isArray(parsed.bounties)) {
            setBounties(parsed.bounties);
          }
          if (Array.isArray(parsed.verifications)) {
            setVerifications(parsed.verifications);
          }
          if (Array.isArray(parsed.receipts)) {
            setReceipts(parsed.receipts);
          }
          if (Array.isArray(parsed.activity)) {
            setActivity(parsed.activity);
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
        bounties,
        verifications,
        receipts,
        activity,
        settings,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in demo mode.
    }
  }, [hydrated, bounties, verifications, receipts, activity, settings]);

  const activeWorkspace = useMemo(() => {
    return (
      demoWorkspaces.find((w) => w.id === settings.workspaceId) ??
      demoWorkspaces[2]
    );
  }, [settings.workspaceId]);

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

    setBounties((prev) => [created, ...prev]);
    setActivity((prev) => [event, ...prev]);
    return created;
  };

  const claimDemoBounty = (bountyId: string) => {
    const now = DEMO_NOW;
    setBounties((prev) =>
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
    setActivity((prev) => [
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

  const getBountyById = (id: string) => bounties.find((b) => b.id === id);

  const getVerificationForBounty = (bountyId: string) =>
    verifications.find((v) => v.bountyId === bountyId);

  const getReceiptBundle = (receiptId: string): ReceiptBundle | undefined => {
    const receipt = receipts.find((r) => r.id === receiptId);
    if (!receipt) return undefined;
    const bounty = bounties.find((b) => b.id === receipt.bountyId);
    if (!bounty) return undefined;
    const verification = receipt.verificationId
      ? verifications.find((v) => v.id === receipt.verificationId) ?? null
      : null;
    return { receipt, bounty, verification };
  };

  const clearDemoData = () => {
    setBounties([]);
    setVerifications([]);
    setReceipts([]);
    setActivity([]);
  };

  const resetDemoData = () => {
    setBounties(demoBounties);
    setVerifications(demoVerifications);
    setReceipts(demoReceipts);
    setActivity(demoActivity);
    setSettings(defaultSettings);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <DemoStoreContext.Provider
      value={{
        hydrated,
        integrations,
        authUser,
        oauthConfigured,
        bounties,
        verifications,
        receipts,
        activity,
        activitySeries: demoActivitySeries,
        workspaces: demoWorkspaces,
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

export function useDemoStore() {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error("useDemoStore must be used within DemoStoreProvider");
  }
  return ctx;
}
