/**
 * API Vendite — CORE + scarico magazzino automatico
 *
 * POST: crea vendita simulata
 *   1. Valida stock disponibile
 *   2. Crea record Sale + SaleItems
 *   3. Decrementa quantità prodotti (scarico magazzino)
 *   Tutto in transazione atomica Prisma
 *
 * GET: storico vendite (manager)
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, isManager } from "@/lib/auth";
import type { PaymentMethod } from "@/types";
import { logActivity } from "@/lib/audit";

interface SaleItemInput {
  productId: string;
  quantity: number;
}

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session || !isManager(session)) {
    return NextResponse.json({ error: "Accesso negato" }, { status: 403 });
  }

  const limit = parseInt(request.nextUrl.searchParams.get("limit") || "50");

  const sales = await prisma.sale.findMany({
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      cashier: { select: { name: true } },
      items: {
        include: { product: { select: { name: true } } },
      },
    },
  });

  return NextResponse.json(sales);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
  }

  try {
    const { items, paymentMethod } = (await request.json()) as {
      items: SaleItemInput[];
      paymentMethod: PaymentMethod;
    };

    if (!items?.length || !paymentMethod) {
      return NextResponse.json(
        { error: "Carrello vuoto o metodo pagamento mancante" },
        { status: 400 }
      );
    }

    // Transazione atomica: vendita + scarico magazzino
    const sale = await prisma.$transaction(async (tx) => {
      // 1. Carica prodotti e verifica disponibilità
      const productIds = items.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });

      const productMap = new Map(products.map((p) => [p.id, p]));
      let total = 0;
      const saleItemsData: {
        productId: string;
        quantity: number;
        unitPrice: number;
      }[] = [];

      for (const item of items) {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new Error(`Prodotto ${item.productId} non trovato`);
        }
        if (product.quantity < item.quantity) {
          throw new Error(
            `Stock insufficiente per "${product.name}" (disp: ${product.quantity})`
          );
        }
        total += product.price * item.quantity;
        saleItemsData.push({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: product.price,
        });
      }

      // 2. Crea la vendita simulata
      const newSale = await tx.sale.create({
        data: {
          total: Math.round(total * 100) / 100,
          paymentMethod,
          cashierId: session.id,
          items: { create: saleItemsData },
        },
        include: {
          items: { include: { product: true } },
        },
      });

      // 3. Scarico magazzino: decrementa quantità per ogni prodotto venduto
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { quantity: { decrement: item.quantity } },
        });
      }

      return newSale;
    });

    await logActivity(prisma, {
      actorName: session.name,
      actorRole: session.role,
      actionType: "Vendita",
      details: `Effettuata vendita da ${sale.total.toFixed(2)}€ con ${sale.items.length} articoli`,
      entityType: "Sale",
      entityId: sale.id,
    });

    return NextResponse.json(sale, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Errore durante la vendita";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
