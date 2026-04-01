// DELETE /api/relationships/[id]   — dismiss a manager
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
      SELECT id, client_id, manager_id FROM client_manager_relationships
      WHERE id = ${id} LIMIT 1
    `;

    if (rows.length === 0) return err("Relationship not found", 404);

    const rel = rows[0];

    // Only the client or the manager themselves can end the relationship
    if (rel.client_id !== session.id && rel.manager_id !== session.id) {
      return err("Forbidden", 403);
    }

    await sql`
      UPDATE client_manager_relationships
      SET status = 'dismissed', dismissed_at = NOW(), updated_at = NOW()
      WHERE id = ${id}
    `;

    return ok({ message: "Manager dismissed" });
  } catch (error) {
    return handleRouteError(error);
  }
}
