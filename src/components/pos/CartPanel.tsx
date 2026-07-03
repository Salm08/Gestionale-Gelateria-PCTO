"use client";

/**
 * Carrello laterale POS — accumula prodotti, calcola totale in tempo reale.
 * Pulsanti pagamento simulato: Contanti / Carta.
 */
import { Button } from "@/components/ui";
import { formatCurrency } from "@/lib/utils";
import type { CartItem, PaymentMethod } from "@/types";
import {
  Minus,
  Plus,
  Trash2,
  Banknote,
  CreditCard,
  ShoppingBag,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CartPanelProps {
  items: CartItem[];
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
  onCheckout: (method: PaymentMethod) => void;
  isProcessing: boolean;
  className?: string;
  onClose?: () => void;
}

export function CartPanel({
  items,
  onUpdateQuantity,
  onRemove,
  onClear,
  onCheckout,
  isProcessing,
  className,
  onClose,
}: CartPanelProps) {
  /** Totale calcolato in tempo reale dalla somma (prezzo × qty) */
  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 w-80 flex-col border-l border-[rgb(var(--border))] bg-[rgb(var(--card))]",
        className
      )}
    >
      {/* Header carrello */}
      <div className="flex items-center justify-between border-b border-[rgb(var(--border))] p-4">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-brand-600" />
          <h2 className="font-semibold">Carrello</h2>
          {itemCount > 0 && (
            <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white">
              {itemCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <button
              onClick={onClear}
              className="rounded-md px-2 py-1 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              Svuota
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="rounded-md p-2 text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))] md:hidden"
              aria-label="Chiudi carrello"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Lista articoli */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4">
        {items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-[rgb(var(--muted-foreground))]">
            <ShoppingBag className="mb-3 h-12 w-12 opacity-30" />
            <p className="text-sm">Carrello vuoto</p>
            <p className="text-xs">Clicca su un prodotto per aggiungerlo</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.product.id}
                className="animate-slide-in rounded-lg border border-[rgb(var(--border))] p-3"
              >
                <div className="mb-2 flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium">{item.product.name}</p>
                    <p className="text-xs text-[rgb(var(--muted-foreground))]">
                      {formatCurrency(item.product.price)} cad.
                    </p>
                  </div>
                  <button
                    onClick={() => onRemove(item.product.id)}
                    className="rounded p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Controlli quantità */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onUpdateQuantity(item.product.id, -1)}
                      className="flex h-9 w-9 items-center justify-center rounded-md border hover:bg-[rgb(var(--muted))] touch-manipulation"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => onUpdateQuantity(item.product.id, 1)}
                      disabled={item.quantity >= item.product.quantity}
                      className="flex h-9 w-9 items-center justify-center rounded-md border hover:bg-[rgb(var(--muted))] disabled:opacity-40 touch-manipulation"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <span className="text-sm font-semibold">
                    {formatCurrency(item.product.price * item.quantity)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer: totale + pagamento simulato */}
      <div className="shrink-0 border-t border-[rgb(var(--border))] p-4">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-lg font-medium">Totale</span>
          <span className="text-2xl font-bold text-brand-600 dark:text-brand-400">
            {formatCurrency(total)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            className="w-full min-h-11 touch-manipulation"
            disabled={items.length === 0 || isProcessing}
            onClick={() => onCheckout("CASH")}
          >
            <Banknote className="h-4 w-4" />
            Contanti
          </Button>
          <Button
            className="w-full min-h-11 touch-manipulation"
            disabled={items.length === 0 || isProcessing}
            onClick={() => onCheckout("CARD")}
          >
            <CreditCard className="h-4 w-4" />
            Carta
          </Button>
        </div>

        <p className="mt-2 text-center text-[10px] text-[rgb(var(--muted-foreground))]">
          Pagamento simulato — nessuna transazione reale
        </p>
      </div>
    </aside>
  );
}
