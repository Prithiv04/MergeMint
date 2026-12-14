import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import { generateHoldInvoiceForBounty } from "@/lib/server/bounty-service";
import { handleApiError } from "@/lib/server/http";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedSession();
    const { id } = await context.params;
    const bounty = await generateHoldInvoiceForBounty(id, session.userId);
    return NextResponse.json({ bounty });
  } catch (err) {
    return handleApiError(err);
  }
}
