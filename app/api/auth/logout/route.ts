// POST /api/auth/logout
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getSession } from "@/lib/session";
import { hashJti } from "@/lib/auth";
import { COOKIE_NAME } from "@/lib/session";
import { handleRouteError } from "@/lib/api";

export async function POST() {
  try {
    const session = await getSession();

    if (session) {
      const tokenHash = hashJti(session.jti);
      await sql`
        DELETE FROM sessions WHERE token_hash = ${tokenHash}
      `;
    }

    // Build a redirect response and expire the cookie directly on it
    // so the browser receives the Set-Cookie header clearing the session.
    const response = NextResponse.redirect(
      new URL("/login", process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
      { status: 303 }
    );

    response.cookies.set(COOKIE_NAME, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0, // immediately expire
    });

    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
