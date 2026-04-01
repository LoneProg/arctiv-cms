// ============================================================
// Arctiv — Cookie-based session helpers
// ============================================================
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import { verifyToken, hashJti } from "@/lib/auth";
import type { SessionUser } from "@/types";

export const COOKIE_NAME = "arctiv_session";

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 7, // 7 days in seconds
};

// ── Set session cookie ───────────────────────────────────────
export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, COOKIE_OPTIONS);
}

// ── Clear session cookie ─────────────────────────────────────
export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

// ── Get session token from cookie ───────────────────────────
export async function getSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(COOKIE_NAME)?.value ?? null;
}

// ── Validate token + check DB session is still active ───────
export async function getSession(): Promise<SessionUser | null> {
  const token = await getSessionToken();
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  const tokenHash = hashJti(payload.jti);

  const rows = await sql`
    SELECT id FROM sessions
    WHERE token_hash = ${tokenHash}
      AND expires_at > NOW()
    LIMIT 1
  `;

  if (rows.length === 0) return null;

  return { id: payload.sub, role: payload.role, jti: payload.jti };
}

// ── Require session — throws 401-shaped error if missing ────
export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    throw new SessionError("Unauthorized");
  }
  return session;
}

export class SessionError extends Error {
  status = 401;
  constructor(message: string) {
    super(message);
    this.name = "SessionError";
  }
}
