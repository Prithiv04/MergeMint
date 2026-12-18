import { NextResponse } from "next/server";
import { dedupeReceipts } from "@/lib/dedupe";
import { listLiveBounties, listLiveReceipts } from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";
import {
  isPgEnabled,
  listPgBounties,
  listPgReceipts,
} from "@/lib/server/pg";

export async function GET() {
  try {
    const pg = isPgEnabled();
    const [bounties, rawReceipts] = pg
      ? await Promise.all([listPgBounties(), listPgReceipts()])
      : [listLiveBounties(), listLiveReceipts()];
    const receipts = dedupeReceipts(rawReceipts, bounties);
    return NextResponse.json({ receipts });
  } catch (err) {
    return handleApiError(err);
  }
}
