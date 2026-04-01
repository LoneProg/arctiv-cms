// GET    /api/content-drafts/[id]   — get single draft
// PATCH  /api/content-drafts/[id]   — manager updates draft OR client approves/rejects
// DELETE /api/content-drafts/[id]   — manager deletes draft
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { UpdateDraftSchema, ReviewDraftSchema } from "@/lib/validate";
import { ok, err, handleRouteError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const rows = await sql`
      SELECT cd.*, sa.platform, sa.account_name
      FROM content_drafts cd
      LEFT JOIN social_accounts sa ON sa.id = cd.social_account_id
      WHERE cd.id = ${id}
        AND (cd.manager_id = ${session.id} OR cd.client_id = ${session.id})
      LIMIT 1
    `;

    if (rows.length === 0) return err("Draft not found", 404);
    return ok({ draft: rows[0] });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const rows = await sql`
      SELECT * FROM content_drafts WHERE id = ${id} LIMIT 1
    `;
    if (rows.length === 0) return err("Draft not found", 404);
    const draft = rows[0];

    const body = await req.json();

    // Client reviewing (approve/reject)
    if (session.role === "client") {
      if (draft.client_id !== session.id) return err("Forbidden", 403);

      const parsed = ReviewDraftSchema.safeParse(body);
      if (!parsed.success) return handleRouteError(parsed.error);

      const { action, rejection_note } = parsed.data;

      const [updated] = await sql`
        UPDATE content_drafts
        SET
          status = ${action},
          rejection_note = ${rejection_note ?? null},
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return ok({ draft: updated });
    }

    // Manager editing own draft
    if (session.role === "manager") {
      if (draft.manager_id !== session.id) return err("Forbidden", 403);

      const parsed = UpdateDraftSchema.safeParse(body);
      if (!parsed.success) return handleRouteError(parsed.error);

      const { caption, media_urls, scheduled_at, status, social_account_id } = parsed.data;

      const [updated] = await sql`
        UPDATE content_drafts
        SET
          caption          = COALESCE(${caption ?? null}, caption),
          media_urls       = COALESCE(${media_urls ? JSON.stringify(media_urls) + '::jsonb' : null}, media_urls),
          scheduled_at     = COALESCE(${scheduled_at ?? null}, scheduled_at),
          status           = COALESCE(${status ?? null}, status),
          social_account_id = COALESCE(${social_account_id ?? null}, social_account_id),
          updated_at       = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return ok({ draft: updated });
    }

    return err("Forbidden", 403);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const rows = await sql`
      SELECT manager_id FROM content_drafts WHERE id = ${id} LIMIT 1
    `;
    if (rows.length === 0) return err("Draft not found", 404);
    if (rows[0].manager_id !== session.id) return err("Forbidden", 403);

    await sql`DELETE FROM content_drafts WHERE id = ${id}`;
    return ok({ message: "Draft deleted" });
  } catch (error) {
    return handleRouteError(error);
  }
}
