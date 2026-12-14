import { NextRequest, NextResponse } from "next/server";
import { verifyLiveBountyContribution } from "@/lib/server/bounty-service";
import { handleApiError } from "@/lib/server/http";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json().catch(() => ({}))) as { prNumber?: number };
    const result = await verifyLiveBountyContribution(id, body.prNumber);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
