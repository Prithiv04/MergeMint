import { NextRequest, NextResponse } from "next/server";
import { syncLiveInvoice } from "@/lib/server/bounty-service";
import { handleApiError } from "@/lib/server/http";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bounty = await syncLiveInvoice(id);
    return NextResponse.json({ bounty });
  } catch (err) {
    return handleApiError(err);
  }
}
