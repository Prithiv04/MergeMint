import { NextResponse } from "next/server";
import {
  GH_TOKEN_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "@/lib/server/auth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  res.cookies.delete(GH_TOKEN_COOKIE_NAME);
  return res;
}
