// GET  /api/hub/posts/[id]/comments   — list comments
// POST /api/hub/posts/[id]/comments   — add a comment
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { CreateCommentSchema } from "@/lib/validate";
import { ok, err, handleRouteError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

export async function GET(
  _req: NextRequest,
  { params }: Params
) {
  try {
    await requireSession();
    const { id: post_id } = await params;

    const comments = await sql`
      SELECT
        hpc.id, hpc.content, hpc.created_at, hpc.author_id,
        u.email AS author_email,
        p.full_name AS author_name, p.avatar_url AS author_avatar
      FROM hub_post_comments hpc
      JOIN users u ON u.id = hpc.author_id
      LEFT JOIN profiles p ON p.user_id = hpc.author_id
      WHERE hpc.post_id = ${post_id}
      ORDER BY hpc.created_at ASC
    `;

    return ok({ comments });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireSession();
    const { id: post_id } = await params;

    const postRows = await sql`SELECT id FROM hub_posts WHERE id = ${post_id} LIMIT 1`;
    if (postRows.length === 0) return err("Post not found", 404);

    const body = await req.json();
    const parsed = CreateCommentSchema.safeParse(body);
    if (!parsed.success) return handleRouteError(parsed.error);

    const [comment] = await sql`
      INSERT INTO hub_post_comments (post_id, author_id, content)
      VALUES (${post_id}, ${session.id}, ${parsed.data.content})
      RETURNING *
    `;

    return ok({ comment }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
