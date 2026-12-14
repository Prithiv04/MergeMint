import { NextRequest, NextResponse } from "next/server";
import { getLiveBountyById } from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bounty = getLiveBountyById(id);
    if (!bounty) {
      return NextResponse.json({ error: "Bounty not found." }, { status: 404 });
    }
    return NextResponse.json({ bounty });
  } catch (err) {
    return handleApiError(err);
  }
}
