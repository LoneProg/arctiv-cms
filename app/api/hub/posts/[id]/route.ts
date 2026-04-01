// DELETE /api/hub/posts/[id]              — delete own post
// POST   /api/hub/posts/[id]/like         — toggle like
// GET    /api/hub/posts/[id]/comments     — get comments
// POST   /api/hub/posts/[id]/comments     — add comment
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { CreateCommentSchema } from "@/lib/validate";
import { ok, err, handleRouteError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const rows = await sql`SELECT author_id FROM hub_posts WHERE id = ${id} LIMIT 1`;
    if (rows.length === 0) return err("Post not found", 404);
    if (rows[0].author_id !== session.id) return err("Forbidden", 403);

    await sql`DELETE FROM hub_posts WHERE id = ${id}`;
    return ok({ message: "Post deleted" });
  } catch (error) {
    return handleRouteError(error);
  }
}
