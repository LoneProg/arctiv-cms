import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";
import { sql } from "@/lib/db";
import Link from "next/link";
import { Settings, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoutButton } from "@/components/logout-button";
import { Badge } from "@/components/ui/badge";

export default async function ClientDashboardPage() {
  const session = await requireSession().catch(() => redirect("/login"));
  if (session.role !== "client") redirect(`/dashboard/${session.role}`);

  // Fetch profile + social accounts + unread notifications count
  const [profileRows, accountRows, notifRows] = await Promise.all([
    sql`SELECT p.full_name, p.avatar_url FROM profiles p WHERE p.user_id = ${session.id} LIMIT 1`,
    sql`SELECT id, platform, account_name, avatar_url, is_active FROM social_accounts WHERE owner_id = ${session.id} ORDER BY created_at ASC`,
    sql`SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = ${session.id} AND is_read = FALSE`,
  ]);

  const profile = profileRows[0] ?? {};
  const accounts = accountRows;
  const unreadCount = notifRows[0]?.count ?? 0;

  return (
    <div className="min-h-screen bg-background font-sans">
      {/* Top bar */}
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
              <Link href="/dashboard/client/settings"><Settings className="h-4 w-4" /></Link>
            </Button>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        {/* Welcome */}
        <div className="mb-10">
          <h1 className="text-2xl font-bold text-foreground">
            Welcome back{profile.full_name ? `, ${profile.full_name}` : ""}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Here is your workspace overview.</p>
        </div>

        {/* Stats row */}
        <div className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: "Connected Accounts", value: accounts.length },
            { label: "Active Accounts", value: accounts.filter((a: { is_active: boolean }) => a.is_active).length },
            { label: "Unread Notifications", value: unreadCount },
            { label: "Pending Approvals", value: "—" },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5">
              <p className="text-2xl font-bold text-foreground">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Social accounts */}
        <section className="mb-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">Connected Accounts</h2>
            <Button size="sm" asChild>
              <Link href="/dashboard/client/accounts/connect">Connect account</Link>
            </Button>
          </div>
          {accounts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
              No accounts connected yet. Click &quot;Connect account&quot; to get started.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {accounts.map((acc: { id: string; platform: string; account_name: string; is_active: boolean }) => (
                <div
                  key={acc.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-card px-5 py-4"
                >
                  <div>
                    <p className="font-medium capitalize text-foreground">{acc.platform}</p>
                    <p className="text-sm text-muted-foreground">{acc.account_name}</p>
                  </div>
                  <Badge variant={acc.is_active ? "default" : "secondary"}>
                    {acc.is_active ? "Active" : "Inactive"}
                  </Badge>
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
              { href: "/dashboard/client/access", label: "Manage Access Grants" },
              { href: "/dashboard/client/hub", label: "Browse Managers Hub" },
              { href: "/dashboard/client/messages", label: "Messages" },
              { href: "/dashboard/client/content", label: "Content Approvals" },
              { href: "/dashboard/client/settings", label: "Settings" },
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
