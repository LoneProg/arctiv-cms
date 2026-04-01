// DELETE /api/access-grants/[id]  — revoke an access grant
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { ok, err, handleRouteError } from "@/lib/api";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const rows = await sql`
      SELECT ag.id, ag.granted_by_id
      FROM access_grants ag
      WHERE ag.id = ${id}
      LIMIT 1
    `;

    if (rows.length === 0) return err("Access grant not found", 404);

    if (rows[0].granted_by_id !== session.id) {
      return err("Forbidden — only the account owner can revoke access", 403);
    }

    await sql`
      UPDATE access_grants
      SET status = 'revoked', revoked_at = NOW()
      WHERE id = ${id}
    `;

    return ok({ message: "Access revoked" });
  } catch (error) {
    return handleRouteError(error);
  }
}
