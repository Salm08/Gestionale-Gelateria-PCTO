/**
 * API Prodotti — CRUD inventario
 * GET: lista prodotti con categoria
 * POST: crea prodotto (solo manager)
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, isManager } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { roundCurrency } from "@/lib/utils";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
  }

  const products = await prisma.product.findMany({
    include: { category: true },
    orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
  });

  return NextResponse.json(products);
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session || !isManager(session)) {
    return NextResponse.json({ error: "Accesso negato" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      name,
      description,
      imageUrl,
      price,
      quantity,
      minQuantity,
      categoryId,
      expiresAt,
    } = body;

    if (!name || price == null || !categoryId) {
      return NextResponse.json(
        { error: "Nome, prezzo e categoria obbligatori" },
        { status: 400 }
      );
    }

    const product = await prisma.product.create({
      data: {
        name,
        description: description || null,
        imageUrl: imageUrl || null,
        price: roundCurrency(parseFloat(price)),
        basePrice: roundCurrency(parseFloat(price)),
        quantity: parseInt(quantity) || 0,
        minQuantity: parseInt(minQuantity) || 5,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        wasteZeroDiscountPercent: 0,
        wasteZeroDiscountActive: false,
        categoryId,
      },
      include: { category: true },
    });

    await logActivity(prisma, {
      actorName: session.name,
      actorRole: session.role,
      actionType: "Creazione Prodotto",
      details: `Creato prodotto ${product.name} a ${product.price.toFixed(2)}€`,
      entityType: "Product",
      entityId: product.id,
    });

    return NextResponse.json(product, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Errore creazione prodotto" }, { status: 500 });
  }
}
