import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import {
  ServiceError,
  submitContributorPayoutInvoice,
} from "@/lib/server/bounty-service";
import { handleApiError } from "@/lib/server/http";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedSession();
    const { id } = await context.params;
    const body = (await req.json().catch(() => null)) as {
      payoutInvoice?: string;
    } | null;

    if (!body || typeof body.payoutInvoice !== "string") {
      throw new ServiceError(
        "payoutInvoice string is required.",
        400,
        "VALIDATION_ERROR"
      );
    }

    const payout = await submitContributorPayoutInvoice(
      id,
      session.userId,
      body.payoutInvoice
    );
    return NextResponse.json({ payout });
  } catch (err) {
    return handleApiError(err);
  }
}
