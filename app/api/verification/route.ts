import { NextResponse } from "next/server";
import { dedupeVerifications } from "@/lib/dedupe";
import { listLiveBounties, listLiveVerifications } from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";
import {
  isPgEnabled,
  listPgBounties,
  listPgVerifications,
} from "@/lib/server/pg";

export async function GET() {
  try {
    const pg = isPgEnabled();
    const [bounties, rawVerifications] = pg
      ? await Promise.all([listPgBounties(), listPgVerifications()])
      : [listLiveBounties(), listLiveVerifications()];
    const verifications = dedupeVerifications(rawVerifications, bounties);
    return NextResponse.json({ verifications });
  } catch (err) {
    return handleApiError(err);
  }
}
