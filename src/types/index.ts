/**
 * Tipi condivisi dell'applicazione.
 * Centralizzati per coerenza tra frontend e API.
 */

export type UserRole = "CASHIER" | "MANAGER";

export interface SessionUser {
  id: string;
  username: string;
  name: string;
  role: UserRole;
}

export interface ProductWithCategory {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: number;
  basePrice: number;
  quantity: number;
  minQuantity: number;
  expiresAt: string | null;
  inventoryDate: string;
  wasteZeroDiscountPercent: number;
  wasteZeroDiscountActive: boolean;
  categoryId: string;
  category: {
    id: string;
    name: string;
    color: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  product: ProductWithCategory;
  quantity: number;
}

export interface Category {
  id: string;
  name: string;
  color: string;
}

export type PaymentMethod = "CASH" | "CARD";

export interface SaleSummary {
  id: string;
  total: number;
  paymentMethod: PaymentMethod;
  cashier: { name: string };
  items: {
    quantity: number;
    unitPrice: number;
    product: { name: string };
  }[];
  createdAt: string;
}

export interface AnalyticsData {
  salesByDay: { date: string; total: number; count: number }[];
  topProducts: { name: string; quantity: number; revenue: number }[];
  salesByHour: { hour: number; count: number; total: number }[];
  paymentBreakdown: { method: string; count: number; total: number }[];
  lowStockProducts: ProductWithCategory[];
  totals: {
    revenue: number;
    salesCount: number;
    avgTicket: number;
  };
}

export interface ActivityLogEntry {
  id: string;
  createdAt: string;
  actorName: string;
  actorRole: UserRole;
  actionType: string;
  details: string;
  entityType: string | null;
  entityId: string | null;
}

export interface WasteZeroCandidate extends ProductWithCategory {
  reason: "SCADENZA" | "FINE_TURNO";
  originalPrice: number;
  discountedPrice: number;
  daysToExpiry: number | null;
}
