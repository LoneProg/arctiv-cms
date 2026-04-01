// DELETE /api/social-accounts/[id]  — deactivate account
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
      SELECT id, owner_id FROM social_accounts WHERE id = ${id} LIMIT 1
    `;

    if (rows.length === 0) return err("Social account not found", 404);

    const account = rows[0];
    if (account.owner_id !== session.id) {
      return err("Forbidden", 403);
    }

    await sql`
      UPDATE social_accounts SET is_active = FALSE WHERE id = ${id}
    `;

    return ok({ message: "Social account deactivated" });
  } catch (error) {
    return handleRouteError(error);
  }
}
