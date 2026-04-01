// GET  /api/messages/[conversationId]   — list messages in a conversation
// POST /api/messages/[conversationId]   — send a message
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { SendMessageSchema } from "@/lib/validate";
import { ok, err, handleRouteError } from "@/lib/api";

type Params = { params: Promise<{ conversationId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireSession();
    const { conversationId } = await params;

    // Verify membership
    const member = await sql`
      SELECT id FROM conversation_participants
      WHERE conversation_id = ${conversationId} AND user_id = ${session.id}
      LIMIT 1
    `;
    if (member.length === 0) return err("Conversation not found", 404);

    const messages = await sql`
      SELECT
        m.id, m.content, m.is_read, m.created_at, m.sender_id,
        u.email AS sender_email,
        p.full_name AS sender_name, p.avatar_url AS sender_avatar
      FROM messages m
      JOIN users u ON u.id = m.sender_id
      LEFT JOIN profiles p ON p.user_id = m.sender_id
      WHERE m.conversation_id = ${conversationId}
      ORDER BY m.created_at ASC
    `;

    // Mark messages from others as read
    await sql`
      UPDATE messages
      SET is_read = TRUE
      WHERE conversation_id = ${conversationId}
        AND sender_id != ${session.id}
        AND is_read = FALSE
    `;

    return ok({ messages });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireSession();
    const { conversationId } = await params;

    // Verify membership
    const member = await sql`
      SELECT id FROM conversation_participants
      WHERE conversation_id = ${conversationId} AND user_id = ${session.id}
      LIMIT 1
    `;
    if (member.length === 0) return err("Conversation not found", 404);

    const body = await req.json();
    const parsed = SendMessageSchema.safeParse({
      conversation_id: conversationId,
      content: body.content,
    });
    if (!parsed.success) return handleRouteError(parsed.error);

    const [message] = await sql`
      INSERT INTO messages (conversation_id, sender_id, content)
      VALUES (${conversationId}, ${session.id}, ${parsed.data.content})
      RETURNING *
    `;

    return ok({ message }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
