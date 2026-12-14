import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import { claimLiveBounty } from "@/lib/server/bounty-service";
import { handleApiError } from "@/lib/server/http";
import type { Person } from "@/lib/types";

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

    const bounty = await claimLiveBounty(id, contributor);
    return NextResponse.json({ bounty });
  } catch (err) {
    return handleApiError(err);
  }
}
