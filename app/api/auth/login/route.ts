// POST /api/auth/login
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { verifyPassword, signToken, hashJti } from "@/lib/auth";
import { setSessionCookie } from "@/lib/session";
import { LoginSchema } from "@/lib/validate";
import { ok, err, handleRouteError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return handleRouteError(parsed.error);
    }

    const { email, password } = parsed.data;
    const lowerEmail = email.toLowerCase();

    const users = await sql`
      SELECT id, email, password_hash, role, is_active, created_at, updated_at
      FROM users
      WHERE email = ${lowerEmail}
      LIMIT 1
    `;

    if (users.length === 0) {
      return err("Invalid credentials", 401);
    }

    const user = users[0];

    if (!user.is_active) {
      return err("Account is deactivated", 403);
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return err("Invalid credentials", 401);
    }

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
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
