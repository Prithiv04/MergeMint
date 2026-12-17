import { NextResponse } from "next/server";
import { dedupeReceipts } from "@/lib/dedupe";
import { listLiveBounties, listLiveReceipts } from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";

export async function GET() {
  try {
    const bounties = listLiveBounties();
    const receipts = dedupeReceipts(listLiveReceipts(), bounties);
    return NextResponse.json({ receipts });
  } catch (err) {
    return handleApiError(err);
  }
}
