/**
 * API Analytics — Dashboard BI (funzionalità avanzata)
 * Aggrega dati vendite per grafici: andamento, top prodotti, picchi orari.
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, isManager } from "@/lib/auth";
import { isLowStock } from "@/lib/utils";
import type { AnalyticsData } from "@/types";

export async function GET() {
  const session = await getSession();
  if (!session || !isManager(session)) {
    return NextResponse.json({ error: "Accesso negato" }, { status: 403 });
  }

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [sales, saleItems, products] = await Promise.all([
    prisma.sale.findMany({
      where: { createdAt: { gte: sevenDaysAgo } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.saleItem.findMany({
      where: { sale: { createdAt: { gte: sevenDaysAgo } } },
      include: { product: { select: { name: true } } },
    }),
    prisma.product.findMany({ include: { category: true } }),
  ]);

  // Vendite per giorno
  const salesByDayMap = new Map<string, { total: number; count: number }>();
  for (const sale of sales) {
    const date = sale.createdAt.toISOString().split("T")[0];
    const existing = salesByDayMap.get(date) || { total: 0, count: 0 };
    existing.total += sale.total;
    existing.count += 1;
    salesByDayMap.set(date, existing);
  }
  const salesByDay = Array.from(salesByDayMap.entries()).map(
    ([date, data]) => ({ date, ...data })
  );

  // Top prodotti venduti
  const productStats = new Map<string, { name: string; quantity: number; revenue: number }>();
  for (const item of saleItems) {
    const key = item.productId;
    const existing = productStats.get(key) || {
      name: item.product.name,
      quantity: 0,
      revenue: 0,
    };
    existing.quantity += item.quantity;
    existing.revenue += item.unitPrice * item.quantity;
    productStats.set(key, existing);
  }
  const topProducts = Array.from(productStats.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 8);

  // Picchi orari
  const hourMap = new Map<number, { count: number; total: number }>();
  for (const sale of sales) {
    const hour = sale.createdAt.getHours();
    const existing = hourMap.get(hour) || { count: 0, total: 0 };
    existing.count += 1;
    existing.total += sale.total;
    hourMap.set(hour, existing);
  }
  const salesByHour = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    count: hourMap.get(hour)?.count || 0,
    total: hourMap.get(hour)?.total || 0,
  }));

  // Breakdown pagamenti
  const paymentMap = new Map<string, { count: number; total: number }>();
  for (const sale of sales) {
    const method = sale.paymentMethod;
    const existing = paymentMap.get(method) || { count: 0, total: 0 };
    existing.count += 1;
    existing.total += sale.total;
    paymentMap.set(method, existing);
  }
  const paymentBreakdown = Array.from(paymentMap.entries()).map(
    ([method, data]) => ({ method, ...data })
  );

  // Prodotti sotto soglia
  const lowStockProducts = products.filter((p) =>
    isLowStock(p.quantity, p.minQuantity)
  );

  const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);

  const analytics: AnalyticsData = {
    salesByDay,
    topProducts,
    salesByHour,
    paymentBreakdown,
    lowStockProducts: lowStockProducts.map((p) => ({
      ...p,
      imageUrl: p.imageUrl ?? null,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      expiresAt: p.expiresAt ? p.expiresAt.toISOString() : null,
      inventoryDate: p.inventoryDate.toISOString(),
    })),
    totals: {
      revenue: Math.round(totalRevenue * 100) / 100,
      salesCount: sales.length,
      avgTicket:
        sales.length > 0
          ? Math.round((totalRevenue / sales.length) * 100) / 100
          : 0,
    },
  };

  return NextResponse.json(analytics);
}
