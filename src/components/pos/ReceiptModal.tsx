"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui";
import { formatCurrency } from "@/lib/utils";
import type { PaymentMethod } from "@/types";
import { Printer, X } from "lucide-react";

type ReceiptItem = {
  quantity: number;
  unitPrice: number;
  product: { name: string };
};

type ReceiptSale = {
  id: string;
  total: number;
  paymentMethod: PaymentMethod;
  createdAt: string;
  items: ReceiptItem[];
};

interface ReceiptModalProps {
  open: boolean;
  sale: ReceiptSale | null;
  onClose: () => void;
}

function formatReceiptDate(date: Date): string {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

function buildBarcode(value: string) {
  return Array.from(value.slice(0, 24)).map((char, index) => ({
    key: `${char}-${index}`,
    width: 1 + (char.charCodeAt(0) % 3),
  }));
}

export function ReceiptModal({ open, sale, onClose }: ReceiptModalProps) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    if (!open) return;

    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [open]);

  const barcode = useMemo(
    () => buildBarcode(sale?.id || "gelateria-tech-receipt"),
    [sale?.id]
  );

  if (!open || !sale) return null;

  const subtotal = sale.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Anteprima scontrino"
      onClick={onClose}
    >
      <div
        className="receipt-printable w-full max-w-md overflow-hidden rounded-3xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-dashed border-[rgb(var(--border))] px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-[rgb(var(--muted-foreground))]">
              Scontrino digitale
            </p>
            <h2 className="text-lg font-semibold">Anteprima stampa</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))]"
            aria-label="Chiudi ricevuta"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="bg-white px-5 py-6 font-mono text-slate-900">
          <div className="text-center">
            <p className="text-base font-bold uppercase tracking-[0.2em]">
              Gelateria Tech - Progetto PCTO
            </p>
            <p className="mt-1 text-[11px] uppercase tracking-[0.22em] text-slate-500">
              Via del Gusto 12 - Cassa POS
            </p>
          </div>

          <div className="my-5 border-y border-dashed border-slate-300 py-3 text-[11px] leading-5 text-slate-700">
            <div className="flex items-center justify-between gap-4">
              <span>Data</span>
              <span>{formatReceiptDate(now)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span>Metodo</span>
              <span>{sale.paymentMethod === "CASH" ? "Contanti" : "Carta"}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span>Ricevuta</span>
              <span>{sale.id.slice(0, 8).toUpperCase()}</span>
            </div>
          </div>

          <div className="space-y-3">
            {sale.items.map((item) => {
              const lineTotal = item.unitPrice * item.quantity;
              return (
                <div key={`${item.product.name}-${item.unitPrice}`} className="text-[12px]">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-semibold">{item.product.name}</span>
                    <span>{formatCurrency(lineTotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {item.quantity} x {formatCurrency(item.unitPrice)}
                    </span>
                    <span>Subtotale {formatCurrency(lineTotal)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="my-5 border-t border-dashed border-slate-300 pt-4">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span>Totale</span>
              <span className="text-base">{formatCurrency(subtotal)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
              <span>IVA inclusa</span>
              <span>Grazie e torna presto</span>
            </div>
          </div>

          <div className="mb-4 flex justify-center">
            <svg viewBox="0 0 160 60" className="h-16 w-full max-w-[260px]" aria-hidden="true">
              <rect width="160" height="60" fill="white" />
              <g transform="translate(10, 8)" fill="black">
                {barcode.map((bar, index) => {
                  const x = barcode.slice(0, index).reduce((sum, prev) => sum + prev.width * 3, 0);
                  const barWidth = bar.width * 3;
                  return <rect key={bar.key} x={x} y="0" width={barWidth} height="36" />;
                })}
              </g>
              <text x="80" y="52" textAnchor="middle" fontSize="8" fill="#475569">
                {sale.id.slice(0, 12).toUpperCase()}
              </text>
            </svg>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-dashed border-[rgb(var(--border))] px-5 py-4 sm:flex-row">
          <Button className="receipt-no-print w-full" onClick={handlePrint}>
            <Printer className="h-4 w-4" />
            Stampa Scontrino
          </Button>
          <Button variant="secondary" className="receipt-no-print w-full" onClick={onClose}>
            Chiudi
          </Button>
        </div>
      </div>
    </div>
  );
}