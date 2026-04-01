// ============================================================
// Arctiv — API response helpers
// ============================================================
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { SessionError } from "@/lib/session";
import type { ApiError, ApiSuccess } from "@/types";

export function ok<T>(data: T, status = 200): NextResponse<ApiSuccess<T>> {
  return NextResponse.json({ success: true, data }, { status });
}

export function err(message: string, status = 400, details?: Record<string, string[]>): NextResponse<ApiError> {
  return NextResponse.json({ success: false, error: message, details }, { status });
}

// ── Central error handler for route handlers ─────────────────
export function handleRouteError(error: unknown): NextResponse<ApiError> {
  if (error instanceof SessionError) {
    return err(error.message, 401);
  }
  if (error instanceof ZodError) {
    const details: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "root";
      if (!details[key]) details[key] = [];
      details[key].push(issue.message);
    }
    return err("Validation failed", 422, details);
  }
  console.error("[arctiv] route error:", error);
  return err("Internal server error", 500);
}
