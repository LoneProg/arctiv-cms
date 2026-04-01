// GET  /api/messages/conversations         — list user's conversations
// POST /api/messages/conversations         — start a new conversation
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { CreateConversationSchema } from "@/lib/validate";
import { ok, handleRouteError } from "@/lib/api";

export async function GET() {
  try {
    const session = await requireSession();

    const conversations = await sql`
      SELECT
        c.id AS conversation_id,
        c.created_at,
        -- latest message
        lm.content AS last_message,
        lm.created_at AS last_message_at,
        lm.sender_id AS last_sender_id,
        -- unread count
        (
          SELECT COUNT(*)::int FROM messages m2
          WHERE m2.conversation_id = c.id
            AND m2.sender_id != ${session.id}
            AND m2.is_read = FALSE
        ) AS unread_count,
        -- participant details (excluding self)
        COALESCE(
          json_agg(
            json_build_object(
              'user_id', u.id,
              'email', u.email,
              'role', u.role,
              'full_name', p.full_name,
              'avatar_url', p.avatar_url
            )
          ) FILTER (WHERE u.id != ${session.id}),
          '[]'::json
        ) AS participants
      FROM conversations c
      JOIN conversation_participants cp ON cp.conversation_id = c.id AND cp.user_id = ${session.id}
      JOIN conversation_participants cp_all ON cp_all.conversation_id = c.id
      JOIN users u ON u.id = cp_all.user_id
      LEFT JOIN profiles p ON p.user_id = u.id
      LEFT JOIN LATERAL (
        SELECT content, created_at, sender_id
        FROM messages m
        WHERE m.conversation_id = c.id
        ORDER BY m.created_at DESC
        LIMIT 1
      ) lm ON TRUE
      GROUP BY c.id, c.created_at, lm.content, lm.created_at, lm.sender_id
      ORDER BY COALESCE(lm.created_at, c.created_at) DESC
    `;

    return ok({ conversations });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();
    const body = await req.json();
    const parsed = CreateConversationSchema.safeParse(body);
    if (!parsed.success) return handleRouteError(parsed.error);

    const participantIds = Array.from(new Set([session.id, ...parsed.data.participant_ids]));

    // Create conversation
    const [conv] = await sql`
      INSERT INTO conversations DEFAULT VALUES RETURNING id, created_at
    `;

    // Add all participants
    for (const uid of participantIds) {
      await sql`
        INSERT INTO conversation_participants (conversation_id, user_id)
        VALUES (${conv.id}, ${uid})
        ON CONFLICT DO NOTHING
      `;
    }

    return ok({ conversation: conv }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
