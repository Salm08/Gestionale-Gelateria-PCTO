/**
 * API Export — Esportazione CSV e PDF (funzionalità avanzata)
 * Query param: type=inventory|sales, format=csv|pdf
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, isManager } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session || !isManager(session)) {
    return NextResponse.json({ error: "Accesso negato" }, { status: 403 });
  }

  const type = request.nextUrl.searchParams.get("type") || "inventory";
  const format = request.nextUrl.searchParams.get("format") || "csv";

  if (type === "inventory") {
    const products = await prisma.product.findMany({
      include: { category: true },
      orderBy: { name: "asc" },
    });

    if (format === "csv") {
      const header = "ID,Nome,Categoria,Prezzo,Quantità,Soglia Min,Descrizione\n";
      const rows = products
        .map(
          (p) =>
            `${p.id},"${p.name}","${p.category.name}",${p.price},${p.quantity},${p.minQuantity},"${p.description || ""}"`
        )
        .join("\n");

      return new NextResponse(header + rows, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="inventario.csv"',
        },
      });
    }

    // PDF generato lato client via jspdf — restituiamo JSON per il frontend
    return NextResponse.json(products);
  }

  if (type === "sales") {
    const sales = await prisma.sale.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
      include: {
        cashier: { select: { name: true } },
        items: { include: { product: { select: { name: true } } } },
      },
    });

    if (format === "csv") {
      const header =
        "ID,Data,Cassiere,Totale,Metodo,Prodotti\n";
      const rows = sales
        .map((s) => {
          const items = s.items
            .map((i) => `${i.product.name}x${i.quantity}`)
            .join("; ");
          return `${s.id},"${s.createdAt.toISOString()}","${s.cashier.name}",${s.total},${s.paymentMethod},"${items}"`;
        })
        .join("\n");

      return new NextResponse(header + rows, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="vendite.csv"',
        },
      });
    }

    return NextResponse.json(sales);
  }

  return NextResponse.json({ error: "Tipo export non valido" }, { status: 400 });
}
