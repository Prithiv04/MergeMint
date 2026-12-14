import { NextResponse } from "next/server";
import {
  GH_TOKEN_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "@/lib/server/auth";

export async function POST() {
  const res = NextResponse.json(
    { ok: true, disconnected: true },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );

  const expiredCookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
    secure: process.env.NODE_ENV === "production",
  };

  res.cookies.set(SESSION_COOKIE_NAME, "", expiredCookieOptions);
  res.cookies.set(GH_TOKEN_COOKIE_NAME, "", expiredCookieOptions);
  res.cookies.set("mergemint_oauth_state", "", expiredCookieOptions);

  return res;
}
