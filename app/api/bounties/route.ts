import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import { createLiveBounty, ServiceError } from "@/lib/server/bounty-service";
import { listLiveBounties } from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";
import type { Person } from "@/lib/types";

export async function GET() {
  try {
    const bounties = listLiveBounties();
    return NextResponse.json({ bounties });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuthenticatedSession();

    const body = (await req.json().catch(() => null)) as {
      repo?: string;
      issueNumber?: number;
      issueTitle?: string;
      issueUrl?: string | null;
      issueBody?: string;
      amountCkb?: string;
      deadline?: string;
      requireMerge?: boolean;
      baseBranch?: string;
      requiredChecks?: string[];
      protectedPaths?: string[];
      snapshotNote?: string;
      maintainerNotes?: string;
      mode?: "draft" | "awaiting_funding";
    } | null;

    if (!body || typeof body !== "object") {
      throw new ServiceError("Invalid JSON request body.", 400, "VALIDATION_ERROR");
    }

    if (
      typeof body.repo !== "string" ||
      typeof body.issueNumber !== "number" ||
      typeof body.issueTitle !== "string" ||
      typeof body.amountCkb !== "string" ||
      typeof body.deadline !== "string"
    ) {
      throw new ServiceError(
        "Missing required fields: repo, issueNumber, issueTitle, amountCkb, deadline.",
        400,
        "VALIDATION_ERROR"
      );
    }

    const maintainer: Person = {
      id: session.userId,
      name: session.name,
      handle: session.handle,
      role: "Maintainer",
      initials: session.name.slice(0, 2).toUpperCase(),
    };

    const bounty = await createLiveBounty({
      repo: body.repo,
      issueNumber: body.issueNumber,
      issueTitle: body.issueTitle,
      issueUrl: body.issueUrl ?? null,
      issueBody: body.issueBody || "",
      amountCkb: body.amountCkb,
      deadline: body.deadline,
      requireMerge: body.requireMerge ?? true,
      baseBranch: body.baseBranch || "main",
      requiredChecks: Array.isArray(body.requiredChecks)
        ? body.requiredChecks.map(String)
        : [],
      protectedPaths: Array.isArray(body.protectedPaths)
        ? body.protectedPaths.map(String)
        : [],
      snapshotNote: body.snapshotNote || "",
      maintainerNotes: body.maintainerNotes || "",
      mode: body.mode === "awaiting_funding" ? "awaiting_funding" : "draft",
      maintainer,
    });

    return NextResponse.json({ bounty }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
