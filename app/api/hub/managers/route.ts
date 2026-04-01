// GET /api/hub/managers   — browse manager & agency profiles (for Managers Hub)
// Accessible to all authenticated users (clients browse, managers network)
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { ok, handleRouteError } from "@/lib/api";

export async function GET(req: NextRequest) {
  try {
    await requireSession();

    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role"); // 'manager' | 'agency' | null (both)
    const availability = searchParams.get("availability");
    const search = searchParams.get("q");
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "24"), 100);
    const offset = parseInt(searchParams.get("offset") ?? "0");

    // Build filters dynamically
    const roleFilter = role === "manager" || role === "agency" ? role : null;

    const profiles = await sql`
      SELECT
        u.id, u.email, u.role, u.created_at,
        p.full_name, p.avatar_url, p.bio, p.location,
        p.website_url, p.specialties, p.availability,
        p.agency_name, p.team_size,
        (
          SELECT COUNT(*)::int
          FROM client_manager_relationships cmr
          WHERE cmr.manager_id = u.id AND cmr.status = 'active'
        ) AS active_clients_count
      FROM users u
      LEFT JOIN profiles p ON p.user_id = u.id
      WHERE u.is_active = TRUE
        AND u.role IN ('manager', 'agency')
        AND (${roleFilter}::text IS NULL OR u.role = ${roleFilter}::user_role)
        AND (${availability}::text IS NULL OR p.availability = ${availability}::text)
        AND (
          ${search}::text IS NULL
          OR p.full_name ILIKE ${'%' + (search ?? '') + '%'}
          OR p.agency_name ILIKE ${'%' + (search ?? '') + '%'}
          OR p.bio ILIKE ${'%' + (search ?? '') + '%'}
        )
      ORDER BY p.availability ASC NULLS LAST, u.created_at DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `;

    return ok({ profiles, offset, limit });
  } catch (error) {
    return handleRouteError(error);
  }
}
