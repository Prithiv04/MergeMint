import { NextRequest, NextResponse } from "next/server";
import {
  getContributorPayout,
  getLiveBountyById,
  listPaymentEvents,
} from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";
import { assertValidId } from "@/lib/server/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    assertValidId(id, "bountyId");
    const bounty = getLiveBountyById(id);
    if (!bounty) {
      return NextResponse.json({ error: "Bounty not found." }, { status: 404 });
    }
    const payout = getContributorPayout(id);
    const paymentEvents = listPaymentEvents(id);
    return NextResponse.json({ bounty, payout, paymentEvents });
  } catch (err) {
    return handleApiError(err);
  }
}
