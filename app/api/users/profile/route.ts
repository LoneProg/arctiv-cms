// GET   /api/users/profile          — get own profile
// PATCH /api/users/profile          — update own profile
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { UpdateProfileSchema } from "@/lib/validate";
import { ok, handleRouteError } from "@/lib/api";

export async function GET() {
  try {
    const session = await requireSession();

    const rows = await sql`
      SELECT
        u.id, u.email, u.role, u.is_active, u.created_at,
        p.full_name, p.avatar_url, p.bio, p.location, p.website_url,
        p.specialties, p.availability, p.agency_name, p.team_size,
        p.updated_at AS profile_updated_at
      FROM users u
      LEFT JOIN profiles p ON p.user_id = u.id
      WHERE u.id = ${session.id}
      LIMIT 1
    `;

    return ok({ profile: rows[0] ?? null });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireSession();
    const body = await req.json();

    const parsed = UpdateProfileSchema.safeParse(body);
    if (!parsed.success) return handleRouteError(parsed.error);

    const {
      full_name, bio, location, website_url,
      specialties, availability, agency_name, team_size,
    } = parsed.data;

    const [profile] = await sql`
      UPDATE profiles
      SET
        full_name    = COALESCE(${full_name ?? null}, full_name),
        bio          = COALESCE(${bio ?? null}, bio),
        location     = COALESCE(${location ?? null}, location),
        website_url  = COALESCE(${website_url ?? null}, website_url),
        specialties  = COALESCE(${specialties ? JSON.stringify(specialties) + '::text[]' : null}, specialties),
        availability = COALESCE(${availability ?? null}, availability),
        agency_name  = COALESCE(${agency_name ?? null}, agency_name),
        team_size    = COALESCE(${team_size ?? null}, team_size),
        updated_at   = NOW()
      WHERE user_id = ${session.id}
      RETURNING *
    `;

    return ok({ profile });
  } catch (error) {
    return handleRouteError(error);
  }
}
