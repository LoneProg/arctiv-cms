// GET  /api/access-grants           — list grants (caller is owner or grantee)
// POST /api/access-grants           — grant access to a manager/agency
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { GrantAccessSchema } from "@/lib/validate";
import { ok, err, handleRouteError } from "@/lib/api";

export async function GET() {
  try {
    const session = await requireSession();

    // Return grants related to the current user (as owner of accounts or grantee)
    const grants = await sql`
      SELECT
        ag.id, ag.social_account_id, ag.granted_to_id, ag.granted_by_id,
        ag.status, ag.granted_at, ag.revoked_at,
        sa.platform, sa.account_name, sa.avatar_url,
        u.email AS grantee_email,
        p.full_name AS grantee_name, p.avatar_url AS grantee_avatar
      FROM access_grants ag
      JOIN social_accounts sa ON sa.id = ag.social_account_id
      JOIN users u ON u.id = ag.granted_to_id
      LEFT JOIN profiles p ON p.user_id = ag.granted_to_id
      WHERE ag.granted_by_id = ${session.id}
         OR ag.granted_to_id = ${session.id}
      ORDER BY ag.granted_at DESC
    `;

    return ok({ grants });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();

    const body = await req.json();
    const parsed = GrantAccessSchema.safeParse(body);
    if (!parsed.success) return handleRouteError(parsed.error);

    const { social_account_id, granted_to_id } = parsed.data;

    // Verify caller owns the social account
    const accountRows = await sql`
      SELECT id FROM social_accounts
      WHERE id = ${social_account_id} AND owner_id = ${session.id}
      LIMIT 1
    `;
    if (accountRows.length === 0) {
      return err("Social account not found or you do not own it", 403);
    }

    // Verify grantee exists and is manager or agency
    const granteeRows = await sql`
      SELECT id, role FROM users WHERE id = ${granted_to_id} LIMIT 1
    `;
    if (granteeRows.length === 0) return err("Grantee not found", 404);
    if (!["manager", "agency"].includes(granteeRows[0].role)) {
      return err("Access can only be granted to managers or agencies", 400);
    }

    // Upsert: restore if previously revoked
    const [grant] = await sql`
      INSERT INTO access_grants (social_account_id, granted_to_id, granted_by_id, status)
      VALUES (${social_account_id}, ${granted_to_id}, ${session.id}, 'active')
      ON CONFLICT (social_account_id, granted_to_id)
      DO UPDATE SET status = 'active', revoked_at = NULL
      RETURNING *
    `;

    return ok({ grant }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
