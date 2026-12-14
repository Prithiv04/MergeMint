import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import { executeContributorPayout } from "@/lib/server/bounty-service";
import { handleApiError } from "@/lib/server/http";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedSession();
    const { id } = await context.params;
    const payout = await executeContributorPayout(id, session.userId);
    return NextResponse.json({ payout });
  } catch (err) {
    return handleApiError(err);
  }
}
