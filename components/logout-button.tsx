"use client";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST", redirect: "manual" });
    // Full page navigation ensures the browser applies the cleared Set-Cookie
    // header from the logout response before hitting the middleware.
    window.location.href = "/login";
  }

  return (
    <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Log out">
      <LogOut className="h-4 w-4" />
    </Button>
  );
}
