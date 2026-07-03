import { redirect } from "next/navigation";
import { getDefaultRoute, getSession, isManager } from "@/lib/auth";
import { AuditLogPanel } from "@/components/manager/AuditLogPanel";

export default async function AuditLogPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!isManager(session)) redirect(getDefaultRoute(session.role));

  return <AuditLogPanel />;
}