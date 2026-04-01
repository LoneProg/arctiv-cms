// POST /api/hub/posts/[id]/like   — toggle like on a hub post
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { ok, err, handleRouteError } from "@/lib/api";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession();
    const { id: post_id } = await params;

    const postRows = await sql`SELECT id FROM hub_posts WHERE id = ${post_id} LIMIT 1`;
    if (postRows.length === 0) return err("Post not found", 404);

    // Check if already liked
    const existing = await sql`
      SELECT id FROM hub_post_likes WHERE post_id = ${post_id} AND user_id = ${session.id} LIMIT 1
    `;

    if (existing.length > 0) {
      // Unlike
      await sql`DELETE FROM hub_post_likes WHERE post_id = ${post_id} AND user_id = ${session.id}`;
      await sql`UPDATE hub_posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = ${post_id}`;
      return ok({ liked: false });
    } else {
      // Like
      await sql`INSERT INTO hub_post_likes (post_id, user_id) VALUES (${post_id}, ${session.id})`;
      await sql`UPDATE hub_posts SET likes_count = likes_count + 1 WHERE id = ${post_id}`;
      return ok({ liked: true });
    }
  } catch (error) {
    return handleRouteError(error);
  }
}
