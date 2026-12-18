import { NextRequest, NextResponse } from "next/server";
import {
  getContributorPayout,
  getLiveBountyById,
  listPaymentEvents,
} from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";
import { getPgBountyById, isPgEnabled } from "@/lib/server/pg";
import { assertValidId } from "@/lib/server/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    assertValidId(id, "bountyId");
    const pg = isPgEnabled();
    const bounty = pg ? await getPgBountyById(id) : getLiveBountyById(id);
    if (!bounty) {
      return NextResponse.json({ error: "Bounty not found." }, { status: 404 });
    }
    const payout = pg ? null : getContributorPayout(id);
    const paymentEvents = pg ? [] : listPaymentEvents(id);
    return NextResponse.json({ bounty, payout, paymentEvents });
  } catch (err) {
    return handleApiError(err);
  }
}
