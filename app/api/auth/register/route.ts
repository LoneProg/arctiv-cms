// POST /api/auth/register
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { hashPassword, signToken, hashJti } from "@/lib/auth";
import { setSessionCookie } from "@/lib/session";
import { RegisterSchema } from "@/lib/validate";
import { ok, err, handleRouteError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return handleRouteError(parsed.error);
    }

    const { email, password, role, full_name } = parsed.data;
    const lowerEmail = email.toLowerCase();

    // Check uniqueness
    const existing = await sql`
      SELECT id FROM users WHERE email = ${lowerEmail} LIMIT 1
    `;
    if (existing.length > 0) {
      return err("Email already registered", 409);
    }

    const password_hash = await hashPassword(password);

    // Insert user
    const [user] = await sql`
      INSERT INTO users (email, password_hash, role)
      VALUES (${lowerEmail}, ${password_hash}, ${role})
      RETURNING id, email, role, is_active, created_at, updated_at
    `;

    // Create profile
    await sql`
      INSERT INTO profiles (user_id, full_name)
      VALUES (${user.id}, ${full_name})
    `;

    // Issue JWT + store session
    const { token, jti } = await signToken(user.id, user.role);
    const tokenHash = hashJti(jti);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await sql`
      INSERT INTO sessions (user_id, token_hash, ip_address, user_agent, expires_at)
      VALUES (
        ${user.id},
        ${tokenHash},
        ${req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? null},
        ${req.headers.get("user-agent") ?? null},
        ${expiresAt.toISOString()}
      )
    `;

    await setSessionCookie(token);

    return ok({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        is_active: user.is_active,
        created_at: user.created_at,
      },
    }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
