import { NextResponse } from "next/server";
import { dedupeVerifications } from "@/lib/dedupe";
import { listLiveBounties, listLiveVerifications } from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";

export async function GET() {
  try {
    const bounties = listLiveBounties();
    const verifications = dedupeVerifications(listLiveVerifications(), bounties);
    return NextResponse.json({ verifications });
  } catch (err) {
    return handleApiError(err);
  }
}
