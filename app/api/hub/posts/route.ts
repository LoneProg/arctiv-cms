// GET  /api/hub/posts               — paginated feed
// POST /api/hub/posts               — manager or agency creates a post
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { CreateHubPostSchema } from "@/lib/validate";
import { ok, err, handleRouteError } from "@/lib/api";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession();
    const { searchParams } = new URL(req.url);
    const cursor = searchParams.get("cursor"); // ISO timestamp for keyset pagination
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "20"), 50);

    let posts;
    if (cursor) {
      posts = await sql`
        SELECT
          hp.id, hp.content, hp.media_urls, hp.likes_count,
          hp.created_at, hp.updated_at, hp.author_id,
          u.email AS author_email, u.role AS author_role,
          p.full_name AS author_name, p.avatar_url AS author_avatar,
          p.agency_name,
          (SELECT COUNT(*)::int FROM hub_post_comments hpc WHERE hpc.post_id = hp.id) AS comments_count,
          EXISTS(
            SELECT 1 FROM hub_post_likes hpl
            WHERE hpl.post_id = hp.id AND hpl.user_id = ${session.id}
          ) AS liked_by_me
        FROM hub_posts hp
        JOIN users u ON u.id = hp.author_id
        LEFT JOIN profiles p ON p.user_id = hp.author_id
        WHERE hp.created_at < ${cursor}
        ORDER BY hp.created_at DESC
        LIMIT ${limit}
      `;
    } else {
      posts = await sql`
        SELECT
          hp.id, hp.content, hp.media_urls, hp.likes_count,
          hp.created_at, hp.updated_at, hp.author_id,
          u.email AS author_email, u.role AS author_role,
          p.full_name AS author_name, p.avatar_url AS author_avatar,
          p.agency_name,
          (SELECT COUNT(*)::int FROM hub_post_comments hpc WHERE hpc.post_id = hp.id) AS comments_count,
          EXISTS(
            SELECT 1 FROM hub_post_likes hpl
            WHERE hpl.post_id = hp.id AND hpl.user_id = ${session.id}
          ) AS liked_by_me
        FROM hub_posts hp
        JOIN users u ON u.id = hp.author_id
        LEFT JOIN profiles p ON p.user_id = hp.author_id
        ORDER BY hp.created_at DESC
        LIMIT ${limit}
      `;
    }

    const nextCursor = posts.length === limit ? posts[posts.length - 1].created_at : null;

    return ok({ posts, next_cursor: nextCursor });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();

    // Only managers and agencies can post to the hub
    if (session.role === "client") {
      return err("Clients cannot post to the Managers Hub", 403);
    }

    const body = await req.json();
    const parsed = CreateHubPostSchema.safeParse(body);
    if (!parsed.success) return handleRouteError(parsed.error);

    const { content, media_urls } = parsed.data;

    const [post] = await sql`
      INSERT INTO hub_posts (author_id, content, media_urls)
      VALUES (${session.id}, ${content}, ${JSON.stringify(media_urls ?? [])}::jsonb)
      RETURNING *
    `;

    return ok({ post }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
