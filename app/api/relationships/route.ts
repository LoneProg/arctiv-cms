// GET  /api/relationships           — list relationships for current user
// POST /api/relationships           — client hires a manager
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { HireManagerSchema } from "@/lib/validate";
import { ok, err, handleRouteError } from "@/lib/api";

export async function GET() {
  try {
    const session = await requireSession();

    let rows;

    if (session.role === "client") {
      rows = await sql`
        SELECT
          r.id, r.client_id, r.manager_id, r.status, r.hired_at, r.dismissed_at, r.created_at,
          u.email AS manager_email,
          p.full_name AS manager_name, p.avatar_url AS manager_avatar,
          p.bio AS manager_bio, p.specialties AS manager_specialties,
          p.availability AS manager_availability
        FROM client_manager_relationships r
        JOIN users u ON u.id = r.manager_id
        LEFT JOIN profiles p ON p.user_id = r.manager_id
        WHERE r.client_id = ${session.id}
        ORDER BY r.created_at DESC
      `;
    } else if (session.role === "manager") {
      rows = await sql`
        SELECT
          r.id, r.client_id, r.manager_id, r.status, r.hired_at, r.dismissed_at, r.created_at,
          u.email AS client_email,
          p.full_name AS client_name, p.avatar_url AS client_avatar
        FROM client_manager_relationships r
        JOIN users u ON u.id = r.client_id
        LEFT JOIN profiles p ON p.user_id = r.client_id
        WHERE r.manager_id = ${session.id} AND r.status = 'active'
        ORDER BY r.hired_at DESC
      `;
    } else {
      // Agency: see all manager-client relationships within the agency context
      rows = await sql`
        SELECT
          r.id, r.client_id, r.manager_id, r.status, r.hired_at, r.dismissed_at, r.created_at,
          um.email AS manager_email,
          pm.full_name AS manager_name,
          uc.email AS client_email,
          pc.full_name AS client_name
        FROM client_manager_relationships r
        JOIN users um ON um.id = r.manager_id
        LEFT JOIN profiles pm ON pm.user_id = r.manager_id
        JOIN users uc ON uc.id = r.client_id
        LEFT JOIN profiles pc ON pc.user_id = r.client_id
        WHERE r.status = 'active'
        ORDER BY r.hired_at DESC
      `;
    }

    return ok({ relationships: rows });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();

    if (session.role !== "client") {
      return err("Only clients can hire managers", 403);
    }

    const body = await req.json();
    const parsed = HireManagerSchema.safeParse(body);
    if (!parsed.success) return handleRouteError(parsed.error);

    const { manager_id } = parsed.data;

    // Verify manager exists
    const mgr = await sql`
      SELECT id FROM users WHERE id = ${manager_id} AND role = 'manager' LIMIT 1
    `;
    if (mgr.length === 0) return err("Manager not found", 404);

    // Upsert
    const [rel] = await sql`
      INSERT INTO client_manager_relationships (client_id, manager_id, status, hired_at)
      VALUES (${session.id}, ${manager_id}, 'active', NOW())
      ON CONFLICT (client_id, manager_id)
      DO UPDATE SET status = 'active', hired_at = NOW(), dismissed_at = NULL, updated_at = NOW()
      RETURNING *
    `;

    return ok({ relationship: rel }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
