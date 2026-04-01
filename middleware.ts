// ============================================================
// Arctiv — Next.js Middleware
// Protects dashboard routes; redirects unauthenticated users.
// ============================================================
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "CHANGE_THIS_SUPER_SECRET_AT_LEAST_32_CHARS!!"
);

const COOKIE_NAME = "arctiv_session";

// Protected path prefixes by role
const ROLE_PREFIXES: Record<string, string> = {
  client: "/dashboard/client",
  manager: "/dashboard/manager",
  agency: "/dashboard/agency",
};

// Paths that require authentication (any role)
const PROTECTED_PREFIXES = ["/dashboard"];

// Public paths that logged-in users should not revisit
const AUTH_PATHS = ["/login", "/register"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(COOKIE_NAME)?.value;

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  const isAuthPage = AUTH_PATHS.some((p) => pathname.startsWith(p));

  // ── Verify token ──────────────────────────────────────────
  let payload: { sub?: string; role?: string } | null = null;
  if (token) {
    try {
      const { payload: p } = await jwtVerify(token, JWT_SECRET);
      payload = p as { sub?: string; role?: string };
    } catch {
      // Invalid or expired token — clear cookie and treat as guest
    }
  }

  // ── Redirect logic ─────────────────────────────────────────
  if (isProtected && !payload) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && payload) {
    const role = payload.role as string | undefined;
    const dest = role ? ROLE_PREFIXES[role] ?? "/dashboard" : "/dashboard";
    return NextResponse.redirect(new URL(dest, req.url));
  }

  // ── Role-based dashboard guard ────────────────────────────
  if (isProtected && payload) {
    const role = payload.role as string | undefined;
    if (!role) return NextResponse.redirect(new URL("/login", req.url));

    const allowedPrefix = ROLE_PREFIXES[role];
    // If hitting the generic /dashboard, redirect to role-specific dashboard
    if (pathname === "/dashboard" || pathname === "/dashboard/") {
      return NextResponse.redirect(new URL(allowedPrefix, req.url));
    }

    // If accessing another role's dashboard, redirect to own
    const accessingWrongDashboard = Object.entries(ROLE_PREFIXES).some(
      ([r, prefix]) => r !== role && pathname.startsWith(prefix)
    );
    if (accessingWrongDashboard) {
      return NextResponse.redirect(new URL(allowedPrefix, req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/login",
    "/register",
  ],
};
