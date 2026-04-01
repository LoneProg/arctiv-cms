// GET /api/auth/me
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { ok, err, handleRouteError } from "@/lib/api";

export async function GET() {
  try {
    const session = await requireSession();

    const rows = await sql`
      SELECT
        u.id, u.email, u.role, u.is_active, u.created_at, u.updated_at,
        p.full_name, p.avatar_url, p.bio, p.location, p.website_url,
        p.specialties, p.availability, p.agency_name, p.team_size
      FROM users u
      LEFT JOIN profiles p ON p.user_id = u.id
      WHERE u.id = ${session.id}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return err("User not found", 404);
    }

    const row = rows[0];

    return ok({
      user: {
        id: row.id,
        email: row.email,
        role: row.role,
        is_active: row.is_active,
        created_at: row.created_at,
        updated_at: row.updated_at,
      },
      profile: {
        full_name: row.full_name,
        avatar_url: row.avatar_url,
        bio: row.bio,
        location: row.location,
        website_url: row.website_url,
        specialties: row.specialties,
        availability: row.availability,
        agency_name: row.agency_name,
        team_size: row.team_size,
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
