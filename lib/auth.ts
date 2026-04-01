// ============================================================
// Arctiv — Auth helpers (bcrypt + JWT via jose)
// ============================================================
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { createHash, randomUUID } from "crypto";
import type { JwtPayload, UserRole } from "@/types";

const SALT_ROUNDS = 12;
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "CHANGE_THIS_SUPER_SECRET_AT_LEAST_32_CHARS!!"
);
const JWT_EXPIRY = "7d";

// ── Password utilities ──────────────────────────────────────
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// ── JWT utilities ───────────────────────────────────────────
export async function signToken(userId: string, role: UserRole): Promise<{ token: string; jti: string }> {
  const jti = randomUUID();
  const token = await new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRY)
    .sign(JWT_SECRET);
  return { token, jti };
}

export async function verifyToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as JwtPayload;
  } catch {
    return null;
  }
}

// ── Token hash (for DB storage — we store SHA-256 of jti) ───
export function hashJti(jti: string): string {
  return createHash("sha256").update(jti).digest("hex");
}
