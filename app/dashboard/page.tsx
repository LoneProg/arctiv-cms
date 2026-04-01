import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

// /dashboard — just redirect to the role-specific dashboard
export default async function DashboardRootPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  redirect(`/dashboard/${session.role}`);
}
