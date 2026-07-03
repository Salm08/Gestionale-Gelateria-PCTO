import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, isManager } from "@/lib/auth";
import { isWithinNextDays, roundCurrency } from "@/lib/utils";
import { logActivity } from "@/lib/audit";
import type { WasteZeroCandidate } from "@/types";

const DEFAULT_DISCOUNT = 50;

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function daysUntil(date: Date | null): number | null {
  if (!date) return null;
  const diff = date.getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function mapCandidate(product: {
  id: string;
  name: string;
  description: string | null;
  price: number;
  basePrice: number;
  imageUrl: string | null;
  quantity: number;
  minQuantity: number;
  expiresAt: Date | null;
  inventoryDate: Date;
  wasteZeroDiscountPercent: number;
  wasteZeroDiscountActive: boolean;
  categoryId: string;
  category: { id: string; name: string; color: string };
}): WasteZeroCandidate | null {
  if (product.quantity <= 0 || product.wasteZeroDiscountActive) return null;

  const now = new Date();
  const expiryCandidate =
    product.expiresAt != null && isWithinNextDays(product.expiresAt, 2);
  const endOfShiftCandidate = product.inventoryDate < startOfToday();

  if (!expiryCandidate && !endOfShiftCandidate) return null;

  const originalPrice = product.basePrice > 0 ? product.basePrice : product.price;
  const discountedPrice = roundCurrency(
    originalPrice * (1 - DEFAULT_DISCOUNT / 100)
  );

    return {
    ...product,
      imageUrl: product.imageUrl,
    category: product.category,
    expiresAt: product.expiresAt ? product.expiresAt.toISOString() : null,
    inventoryDate: product.inventoryDate.toISOString(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    reason: expiryCandidate ? "SCADENZA" : "FINE_TURNO",
    originalPrice,
    discountedPrice,
    daysToExpiry: daysUntil(product.expiresAt),
  };
}

export async function GET() {
  const session = await getSession();
  if (!session || !isManager(session)) {
    return NextResponse.json({ error: "Accesso negato" }, { status: 403 });
  }

  const products = await prisma.product.findMany({
    include: { category: true },
    orderBy: [{ expiresAt: "asc" }, { inventoryDate: "asc" }, { name: "asc" }],
  });

  const candidates = products
    .map((product) => mapCandidate(product))
    .filter(Boolean) as WasteZeroCandidate[];

  return NextResponse.json({
    candidates,
    totals: {
      count: candidates.length,
      expiryCount: candidates.filter((item) => item.reason === "SCADENZA").length,
      endOfShiftCount: candidates.filter((item) => item.reason === "FINE_TURNO").length,
    },
  });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session || !isManager(session)) {
    return NextResponse.json({ error: "Accesso negato" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const discountPercent =
    typeof body.discountPercent === "number" ? body.discountPercent : DEFAULT_DISCOUNT;

  const products = await prisma.product.findMany({
    where: {
      quantity: { gt: 0 },
      wasteZeroDiscountActive: false,
    },
    include: { category: true },
  });

  const targets = products.filter((product) => {
    const expiryCandidate =
      product.expiresAt != null && isWithinNextDays(product.expiresAt, 2);
    const endOfShiftCandidate = product.inventoryDate < startOfToday();
    return expiryCandidate || endOfShiftCandidate;
  });

  const updated = await prisma.$transaction(async (tx) => {
    const changes = [] as WasteZeroCandidate[];

    for (const product of targets) {
      const originalPrice = product.basePrice > 0 ? product.basePrice : product.price;
      const discountedPrice = roundCurrency(
        originalPrice * (1 - discountPercent / 100)
      );

      const next = await tx.product.update({
        where: { id: product.id },
        data: {
          basePrice: originalPrice,
          price: discountedPrice,
          wasteZeroDiscountPercent: discountPercent,
          wasteZeroDiscountActive: true,
        },
        include: { category: true },
      });

      changes.push({
        ...next,
        expiresAt: next.expiresAt ? next.expiresAt.toISOString() : null,
        inventoryDate: next.inventoryDate.toISOString(),
        createdAt: next.createdAt.toISOString(),
        updatedAt: next.updatedAt.toISOString(),
        reason:
          next.expiresAt && isWithinNextDays(next.expiresAt, 2)
            ? "SCADENZA"
            : "FINE_TURNO",
        originalPrice,
        discountedPrice,
          imageUrl: next.imageUrl,
        daysToExpiry: daysUntil(next.expiresAt),
      });
    }

    return changes;
  });

  await logActivity(prisma, {
    actorName: session.name,
    actorRole: session.role,
    actionType: "Attivazione Spreco Zero",
    details: `Applicato sconto del ${discountPercent}% a ${updated.length} prodotti (${updated
      .map((product) => product.name)
      .join(", ") || "nessun prodotto"})`,
    entityType: "Product",
    entityId: null,
  });

  return NextResponse.json({
    updatedCount: updated.length,
    products: updated,
  });
}