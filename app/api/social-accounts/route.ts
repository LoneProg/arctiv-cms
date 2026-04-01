// GET /api/social-accounts        — list current user's accounts
// POST /api/social-accounts       — connect a new account
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { CreateSocialAccountSchema } from "@/lib/validate";
import { ok, handleRouteError } from "@/lib/api";

export async function GET() {
  try {
    const session = await requireSession();

    const accounts = await sql`
      SELECT
        id, owner_id, platform, account_name,
        platform_account_id, avatar_url, is_active,
        created_at, updated_at
      FROM social_accounts
      WHERE owner_id = ${session.id}
      ORDER BY created_at ASC
    `;

    return ok({ accounts });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();

    // Only clients and agencies can own social accounts
    if (session.role === "manager") {
      return ok({ error: "Managers cannot own social accounts" }, 403);
    }

    const body = await req.json();
    const parsed = CreateSocialAccountSchema.safeParse(body);
    if (!parsed.success) return handleRouteError(parsed.error);

    const { platform, account_name, platform_account_id, avatar_url } = parsed.data;

    const [account] = await sql`
      INSERT INTO social_accounts
        (owner_id, platform, account_name, platform_account_id, avatar_url)
      VALUES
        (${session.id}, ${platform}, ${account_name},
         ${platform_account_id ?? null}, ${avatar_url ?? null})
      RETURNING
        id, owner_id, platform, account_name,
        platform_account_id, avatar_url, is_active,
        created_at, updated_at
    `;

    return ok({ account }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
