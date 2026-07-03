/**
 * Layout con sidebar per le pagine autenticate.
 * Verifica sessione server-side e passa dati al client.
 */
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Sidebar } from "@/components/layout/Sidebar";
import { isLowStock } from "@/lib/utils";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  // Conta prodotti sotto soglia per alert sidebar (solo manager)
  let lowStockCount = 0;
  if (session.role === "MANAGER") {
    const products = await prisma.product.findMany({
      select: { quantity: true, minQuantity: true },
    });
    lowStockCount = products.filter((p) =>
      isLowStock(p.quantity, p.minQuantity)
    ).length;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar user={session} lowStockCount={lowStockCount} />
      <main className="flex-1 overflow-y-auto bg-[rgb(var(--background))]">
        {children}
      </main>
    </div>
  );
}
