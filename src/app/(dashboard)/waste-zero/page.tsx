import { redirect } from "next/navigation";
import { getDefaultRoute, getSession, isManager } from "@/lib/auth";
import { WasteZeroPanel } from "@/components/manager/WasteZeroPanel";

export default async function WasteZeroPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!isManager(session)) redirect(getDefaultRoute(session.role));

  return <WasteZeroPanel />;
}