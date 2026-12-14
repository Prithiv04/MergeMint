import { cookies } from "next/headers";
import {
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "@/lib/server/crypto";

export const SESSION_COOKIE_NAME = "mergemint_session";

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;
  return verifySessionToken(raw);
}

export function createSessionCookieValue(user: {
  userId: string;
  handle: string;
  name: string;
  avatarUrl: string | null;
}) {
  return signSessionToken({
    ...user,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
}
