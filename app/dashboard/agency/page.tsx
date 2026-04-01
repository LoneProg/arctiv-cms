import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";
import { sql } from "@/lib/db";
import Link from "next/link";
import { Settings, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoutButton } from "@/components/logout-button";

export default async function AgencyDashboardPage() {
  const session = await requireSession().catch(() => redirect("/login"));
  if (session.role !== "agency") redirect(`/dashboard/${session.role}`);

  const [profileRows, notifRows, clientRows] = await Promise.all([
    sql`SELECT p.full_name, p.agency_name FROM profiles p WHERE p.user_id = ${session.id} LIMIT 1`,
    sql`SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = ${session.id} AND is_read = FALSE`,
    sql`
      SELECT
        cmr.id, cmr.client_id, cmr.manager_id, cmr.status,
        uc.email AS client_email, pc.full_name AS client_name,
        um.email AS manager_email, pm.full_name AS manager_name
      FROM client_manager_relationships cmr
      JOIN users uc ON uc.id = cmr.client_id
      LEFT JOIN profiles pc ON pc.user_id = cmr.client_id
      JOIN users um ON um.id = cmr.manager_id
      LEFT JOIN profiles pm ON pm.user_id = cmr.manager_id
      WHERE cmr.status = 'active'
      ORDER BY cmr.hired_at DESC
      LIMIT 50
    `,
  ]);

  const profile = profileRows[0] ?? {};
  const unreadCount = notifRows[0]?.count ?? 0;
  const clients = clientRows;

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
              <Link href="/dashboard/agency/settings"><Settings className="h-4 w-4" /></Link>
            </Button>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-10">
          <h1 className="text-2xl font-bold text-foreground">
            {profile.agency_name ?? profile.full_name ?? "Agency"} — Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your team, clients, and operations.
          </p>
        </div>

        {/* Stats */}
        <div className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: "Active Relationships", value: clients.length },
            { label: "Unread Notifications", value: unreadCount },
            { label: "Team Members", value: "—" },
            { label: "Pending Actions", value: "—" },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5">
              <p className="text-2xl font-bold text-foreground">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Active relationships */}
        <section className="mb-10">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Active Client — Manager Pairs</h2>
          {clients.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
              No active client-manager relationships yet.
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary">
                  <tr>
                    <th className="px-5 py-3 text-left font-medium text-muted-foreground">Client</th>
                    <th className="px-5 py-3 text-left font-medium text-muted-foreground">Manager</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {clients.map((r: { id: string; client_name: string; client_email: string; manager_name: string; manager_email: string }) => (
                    <tr key={r.id} className="bg-card">
                      <td className="px-5 py-3 text-foreground">{r.client_name ?? r.client_email}</td>
                      <td className="px-5 py-3 text-foreground">{r.manager_name ?? r.manager_email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Quick links */}
        <section>
          <h2 className="mb-4 text-lg font-semibold text-foreground">Quick actions</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {[
              { href: "/dashboard/agency/team", label: "Team Management" },
              { href: "/dashboard/agency/clients", label: "Client Portfolio" },
              { href: "/dashboard/agency/hub", label: "Managers Hub" },
              { href: "/dashboard/agency/messages", label: "Messages" },
              { href: "/dashboard/agency/settings", label: "Settings" },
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
