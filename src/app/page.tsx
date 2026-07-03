/**
 * Homepage: reindirizza alla pagina appropriata in base alla sessione.
 */
import { redirect } from "next/navigation";
import { getSession, getDefaultRoute } from "@/lib/auth";

export default async function HomePage() {
  const session = await getSession();
  if (!session) redirect("/login");
  redirect(getDefaultRoute(session.role));
}
