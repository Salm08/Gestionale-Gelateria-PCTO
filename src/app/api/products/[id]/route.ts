/**
 * API Prodotto singolo — GET, PUT, DELETE
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, isManager } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { roundCurrency } from "@/lib/utils";

type RouteParams = { params: { id: string } };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const product = await prisma.product.findUnique({
    where: { id: params.id },
    include: { category: true },
  });

  if (!product) {
    return NextResponse.json({ error: "Prodotto non trovato" }, { status: 404 });
  }

  return NextResponse.json(product);
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session || !isManager(session)) {
    return NextResponse.json({ error: "Accesso negato" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const original = await prisma.product.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        price: true,
        quantity: true,
        minQuantity: true,
        expiresAt: true,
      },
    });

    if (!original) {
      return NextResponse.json({ error: "Prodotto non trovato" }, { status: 404 });
    }

    const nextPrice = roundCurrency(parseFloat(body.price));
    const product = await prisma.product.update({
      where: { id: params.id },
      data: {
        name: body.name,
        description: body.description ?? null,
        imageUrl: body.imageUrl || null,
        price: nextPrice,
        basePrice: nextPrice,
        quantity: parseInt(body.quantity),
        minQuantity: parseInt(body.minQuantity),
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        wasteZeroDiscountPercent: 0,
        wasteZeroDiscountActive: false,
        categoryId: body.categoryId,
      },
      include: { category: true },
    });

    const changes: string[] = [];
    if (original.price !== product.price) {
      changes.push(
        `prezzo da ${original.price.toFixed(2)}€ a ${product.price.toFixed(2)}€`
      );
    }
    if (original.quantity !== product.quantity) {
      changes.push(`quantità da ${original.quantity} a ${product.quantity}`);
    }
    if (original.minQuantity !== product.minQuantity) {
      changes.push(
        `soglia da ${original.minQuantity} a ${product.minQuantity}`
      );
    }
    if ((original.expiresAt?.toISOString() ?? null) !== (product.expiresAt?.toISOString() ?? null)) {
      changes.push("scadenza aggiornata");
    }

    await logActivity(prisma, {
      actorName: session.name,
      actorRole: session.role,
      actionType: "Modifica Prodotto",
      details: `Modificato ${product.name}: ${changes.join(", ") || "nessuna variazione rilevante"}`,
      entityType: "Product",
      entityId: product.id,
    });

    return NextResponse.json(product);
  } catch {
    return NextResponse.json({ error: "Errore aggiornamento" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session || !isManager(session)) {
    return NextResponse.json({ error: "Accesso negato" }, { status: 403 });
  }

  try {
    const existing = await prisma.product.findUnique({
      where: { id: params.id },
      select: { id: true, name: true },
    });
    await prisma.product.delete({ where: { id: params.id } });

    if (existing) {
      await logActivity(prisma, {
        actorName: session.name,
        actorRole: session.role,
        actionType: "Eliminazione Prodotto",
        details: `Eliminato prodotto ${existing.name}`,
        entityType: "Product",
        entityId: existing.id,
      });
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Errore eliminazione" }, { status: 500 });
  }
}
