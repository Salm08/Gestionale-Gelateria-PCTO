/**
 * Utility per unire classi CSS condizionali (pattern cn() di shadcn).
 */
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formatta un importo in EUR con simbolo €.
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

/**
 * Formatta data/ora in formato italiano.
 */
export function formatDateTime(date: string | Date): string {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

/**
 * Converte una data in formato adatto a <input type="datetime-local">.
 */
export function toDateTimeLocalValue(date: string | Date): string {
  const value = new Date(date);
  const offset = value.getTimezoneOffset();
  const local = new Date(value.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

/**
 * Verifica se una data scade entro N giorni da adesso.
 */
export function isWithinNextDays(date: string | Date, days: number): boolean {
  const target = new Date(date).getTime();
  const now = Date.now();
  const threshold = now + days * 24 * 60 * 60 * 1000;
  return target <= threshold;
}

/**
 * Arrotonda a due decimali in modo coerente per i prezzi scontati.
 */
export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Verifica se un prodotto è sotto la soglia di riordino.
 */
export function isLowStock(quantity: number, minQuantity: number): boolean {
  return quantity <= minQuantity;
}
