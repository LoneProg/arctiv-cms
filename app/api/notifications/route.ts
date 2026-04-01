// GET   /api/notifications           — list notifications for current user
// PATCH /api/notifications           — mark notifications as read
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { MarkReadSchema } from "@/lib/validate";
import { ok, handleRouteError } from "@/lib/api";

export async function GET() {
  try {
    const session = await requireSession();

    const notifications = await sql`
      SELECT id, type, title, body, metadata, is_read, created_at
      FROM notifications
      WHERE user_id = ${session.id}
      ORDER BY created_at DESC
      LIMIT 50
    `;

    const unread_count = notifications.filter((n: { is_read: boolean }) => !n.is_read).length;

    return ok({ notifications, unread_count });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireSession();
    const body = await req.json();

    const parsed = MarkReadSchema.safeParse(body);
    if (!parsed.success) return handleRouteError(parsed.error);

    const { notification_ids, all } = parsed.data;

    if (all) {
      await sql`
        UPDATE notifications SET is_read = TRUE
        WHERE user_id = ${session.id}
      `;
    } else if (notification_ids && notification_ids.length > 0) {
      await sql`
        UPDATE notifications SET is_read = TRUE
        WHERE user_id = ${session.id}
          AND id = ANY(${notification_ids}::uuid[])
      `;
    }

    return ok({ message: "Notifications marked as read" });
  } catch (error) {
    return handleRouteError(error);
  }
}
