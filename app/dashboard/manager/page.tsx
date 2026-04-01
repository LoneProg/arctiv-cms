import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";
import { sql } from "@/lib/db";
import Link from "next/link";
import { Settings, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LogoutButton } from "@/components/logout-button";

export default async function ManagerDashboardPage() {
  const session = await requireSession().catch(() => redirect("/login"));
  if (session.role !== "manager") redirect(`/dashboard/${session.role}`);

  const [profileRows, clientRows, notifRows] = await Promise.all([
    sql`SELECT p.full_name FROM profiles p WHERE p.user_id = ${session.id} LIMIT 1`,
    sql`
      SELECT
        cmr.id, cmr.status, cmr.hired_at,
        u.email AS client_email,
        p.full_name AS client_name, p.avatar_url AS client_avatar
      FROM client_manager_relationships cmr
      JOIN users u ON u.id = cmr.client_id
      LEFT JOIN profiles p ON p.user_id = cmr.client_id
      WHERE cmr.manager_id = ${session.id} AND cmr.status = 'active'
      ORDER BY cmr.hired_at DESC
    `,
    sql`SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = ${session.id} AND is_read = FALSE`,
  ]);

  const profile = profileRows[0] ?? {};
  const clients = clientRows;
  const unreadCount = notifRows[0]?.count ?? 0;

  return (
    <div className="min-h-screen bg-background font-sans">
      <header className="sticky top-0 z-40 border-b border-border bg-card px-6 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/" className="text-lg font-bold text-foreground">Arctiv</Link>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-foreground">
                  {unreadCount}
                </span>
              )}
            </Button>
            <Button variant="ghost" size="icon" aria-label="Settings" asChild>
              <Link href="/dashboard/manager/settings"><Settings className="h-4 w-4" /></Link>
            </Button>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-10">
          <h1 className="text-2xl font-bold text-foreground">
            {profile.full_name ? `${profile.full_name}'s workspace` : "Your workspace"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage all your clients from one place.</p>
        </div>

        {/* Stats */}
        <div className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: "Active Clients", value: clients.length },
            { label: "Unread Messages", value: "—" },
            { label: "Pending Drafts", value: "—" },
            { label: "Notifications", value: unreadCount },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5">
              <p className="text-2xl font-bold text-foreground">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Clients */}
        <section className="mb-10">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Your Clients</h2>
          {clients.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
              No active clients yet. Browse the Managers Hub to get discovered.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {clients.map((c: { id: string; client_name: string; client_email: string; status: string }) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-card px-5 py-4"
                >
                  <div>
                    <p className="font-medium text-foreground">{c.client_name ?? c.client_email}</p>
                    <p className="text-sm text-muted-foreground">{c.client_email}</p>
                  </div>
                  <Badge variant="default">Active</Badge>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick links */}
        <section>
          <h2 className="mb-4 text-lg font-semibold text-foreground">Quick actions</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {[
              { href: "/dashboard/manager/content", label: "Content Calendar" },
              { href: "/dashboard/manager/hub", label: "Managers Hub" },
              { href: "/dashboard/manager/messages", label: "Messages" },
              { href: "/dashboard/manager/settings", label: "Settings" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-xl border border-border bg-card px-5 py-4 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
