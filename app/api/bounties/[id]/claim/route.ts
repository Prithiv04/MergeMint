import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import { claimLiveBounty, ServiceError } from "@/lib/server/bounty-service";
import { handleApiError } from "@/lib/server/http";
import {
  claimPgBounty,
  getPgBountyById,
  isPgEnabled,
  logPgActivityEvent,
} from "@/lib/server/pg";
import type { BountyTimeline, Person } from "@/lib/types";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedSession();
    const { id } = await context.params;

    const contributor: Person = {
      id: session.userId,
      name: session.name,
      handle: session.handle,
      role: "Contributor",
      initials: session.name.slice(0, 2).toUpperCase(),
    };

    let bounty;
    if (isPgEnabled()) {
      const existing = await getPgBountyById(id);
      if (!existing) {
        throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
      }
      if (existing.maintainer.id === contributor.id) {
        throw new ServiceError(
          "The bounty maintainer cannot claim their own bounty.",
          403,
          "FORBIDDEN"
        );
      }
      if (existing.status !== "funded") {
        throw new ServiceError(
          `Cannot claim bounty in status ${existing.status}.`,
          409,
          "INVALID_TRANSITION"
        );
      }
      const now = new Date().toISOString();
      const timeline: BountyTimeline = {
        ...existing.timeline,
        reached: Array.from(
          new Set([...existing.timeline.reached, "funded", "claimed"])
        ) as BountyTimeline["reached"],
        current: "claimed",
      };
      const claimed = await claimPgBounty(id, contributor, timeline, now);
      if (!claimed) {
        throw new ServiceError(
          "Bounty has already been claimed.",
          409,
          "ALREADY_CLAIMED"
        );
      }
      await logPgActivityEvent({
        id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        category: "bounty",
        title: `Bounty #${existing.issueNumber} claimed`,
        detail: `${existing.repo} · Claimed by @${contributor.handle}.`,
        bountyId: id,
        statusLabel: "Claimed",
      });
      bounty = await getPgBountyById(id);
    } else {
      bounty = await claimLiveBounty(id, contributor);
    }
    return NextResponse.json({ bounty });
  } catch (err) {
    return handleApiError(err);
  }
}
