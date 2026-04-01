// GET  /api/content-drafts          — list drafts (filtered by role)
// POST /api/content-drafts          — manager creates a draft
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { CreateDraftSchema } from "@/lib/validate";
import { ok, err, handleRouteError } from "@/lib/api";

export async function GET() {
  try {
    const session = await requireSession();

    let drafts;

    if (session.role === "manager") {
      drafts = await sql`
        SELECT
          cd.*,
          sa.platform, sa.account_name,
          p.full_name AS client_name, p.avatar_url AS client_avatar
        FROM content_drafts cd
        LEFT JOIN social_accounts sa ON sa.id = cd.social_account_id
        LEFT JOIN profiles p ON p.user_id = cd.client_id
        WHERE cd.manager_id = ${session.id}
        ORDER BY cd.created_at DESC
      `;
    } else if (session.role === "client") {
      drafts = await sql`
        SELECT
          cd.*,
          sa.platform, sa.account_name,
          pm.full_name AS manager_name, pm.avatar_url AS manager_avatar
        FROM content_drafts cd
        LEFT JOIN social_accounts sa ON sa.id = cd.social_account_id
        LEFT JOIN profiles pm ON pm.user_id = cd.manager_id
        WHERE cd.client_id = ${session.id}
        ORDER BY cd.created_at DESC
      `;
    } else {
      // Agency: all drafts under clients they have access to
      drafts = await sql`
        SELECT
          cd.*,
          sa.platform, sa.account_name,
          pm.full_name AS manager_name,
          pc.full_name AS client_name
        FROM content_drafts cd
        LEFT JOIN social_accounts sa ON sa.id = cd.social_account_id
        LEFT JOIN profiles pm ON pm.user_id = cd.manager_id
        LEFT JOIN profiles pc ON pc.user_id = cd.client_id
        ORDER BY cd.created_at DESC
        LIMIT 200
      `;
    }

    return ok({ drafts });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();

    if (session.role !== "manager") {
      return err("Only managers can create content drafts", 403);
    }

    const body = await req.json();
    const parsed = CreateDraftSchema.safeParse(body);
    if (!parsed.success) return handleRouteError(parsed.error);

    const { client_id, social_account_id, caption, media_urls, scheduled_at } = parsed.data;

    // Verify the manager has an active relationship with this client
    const rel = await sql`
      SELECT id FROM client_manager_relationships
      WHERE manager_id = ${session.id} AND client_id = ${client_id} AND status = 'active'
      LIMIT 1
    `;
    if (rel.length === 0) {
      return err("You do not have an active relationship with this client", 403);
    }

    const [draft] = await sql`
      INSERT INTO content_drafts
        (manager_id, client_id, social_account_id, caption, media_urls, scheduled_at, status)
      VALUES (
        ${session.id},
        ${client_id},
        ${social_account_id ?? null},
        ${caption ?? null},
        ${JSON.stringify(media_urls ?? [])}::jsonb,
        ${scheduled_at ?? null},
        'draft'
      )
      RETURNING *
    `;

    return ok({ draft }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
