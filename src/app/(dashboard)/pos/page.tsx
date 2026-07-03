"use client";

/**
 * Pagina POS — Interfaccia cassiere (CORE).
 * Griglia prodotti + carrello + pagamento simulato con scarico magazzino.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ProductGrid } from "@/components/pos/ProductGrid";
import { CartPanel } from "@/components/pos/CartPanel";
import { ReceiptModal } from "@/components/pos/ReceiptModal";
import { isLowStock } from "@/lib/utils";
import type {
  ProductWithCategory,
  Category,
  CartItem,
  PaymentMethod,
} from "@/types";
import { RefreshCw, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

export default function POSPage() {
  const [products, setProducts] = useState<ProductWithCategory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [receiptSale, setReceiptSale] = useState<{
    id: string;
    total: number;
    paymentMethod: PaymentMethod;
    createdAt: string;
    items: {
      quantity: number;
      unitPrice: number;
      product: { name: string };
    }[];
  } | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const hasLoadedProducts = useRef(false);
  const previousLowStockIds = useRef<Set<string>>(new Set());

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  /** Carica prodotti e categorie dall'API */
  const fetchData = useCallback(async () => {
    const [prodRes, catRes] = await Promise.all([
      fetch("/api/products"),
      fetch("/api/categories"),
    ]);
    const nextProducts = (await prodRes.json()) as ProductWithCategory[];
    const nextCategories = (await catRes.json()) as Category[];

    const nextLowStockIds = new Set(
      nextProducts
        .filter((product) => isLowStock(product.quantity, product.minQuantity))
        .map((product) => product.id)
    );

    if (hasLoadedProducts.current) {
      nextProducts.forEach((product) => {
        const wasLowStock = previousLowStockIds.current.has(product.id);
        const isNowLowStock = nextLowStockIds.has(product.id);
        if (!wasLowStock && isNowLowStock) {
          toast.warning(`Attenzione: scorte scarse per ${product.name}!`);
        }
      });
    }

    previousLowStockIds.current = nextLowStockIds;
    hasLoadedProducts.current = true;

    setProducts(nextProducts);
    setCategories(nextCategories);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /** Aggiunge prodotto al carrello (o incrementa qty se già presente) */
  const addToCart = (product: ProductWithCategory) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.quantity) return prev;
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });

    toast.success(`${product.name} aggiunto!`);
  };

  /** Modifica quantità nel carrello (+/-) */
  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.product.id !== productId) return i;
          const newQty = i.quantity + delta;
          if (newQty <= 0) return null;
          if (newQty > i.product.quantity) return i;
          return { ...i, quantity: newQty };
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  /**
   * Checkout simulato — invia vendita all'API che:
   * 1. Crea la transazione fittizia
   * 2. Decrementa lo stock (scarico magazzino automatico)
   */
  const handleCheckout = async (method: PaymentMethod) => {
    setIsProcessing(true);
    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentMethod: method,
          items: cart.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setReceiptSale(data);
      setCart([]);
      setIsCartOpen(false);
      toast.success("Pagamento completato con successo!");
      await fetchData(); // Ricarica prodotti con stock aggiornato
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore pagamento");
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[rgb(var(--background))] md:flex-row">
      {/* Area prodotti */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 pb-24 sm:px-6 md:pb-6">
        <div className="mb-4 flex items-center justify-between gap-3 md:mb-6">
          <div>
            <h1 className="text-2xl font-bold">Cassa POS</h1>
            <p className="text-sm text-[rgb(var(--muted-foreground))]">
            Seleziona i prodotti da aggiungere al carrello
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg transition-transform active:scale-95 md:hidden"
            aria-label="Apri carrello"
          >
            <ShoppingBag className="h-5 w-5" />
            {cartItemCount > 0 && (
              <span className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-brand-700 shadow">
                {cartItemCount}
              </span>
            )}
          </button>
        </div>
        <ProductGrid
          products={products}
          categories={categories}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          onAddToCart={addToCart}
        />
      </div>

      {/* Carrello laterale desktop */}
      <div className="hidden h-full min-h-0 md:block">
        <CartPanel
          items={cart}
          onUpdateQuantity={updateQuantity}
          onRemove={removeFromCart}
          onClear={() => setCart([])}
          onCheckout={handleCheckout}
          isProcessing={isProcessing}
          className="h-full min-h-0 md:w-80"
        />
      </div>

      {/* Carrello mobile a comparsa */}
      {isCartOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Chiudi carrello"
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsCartOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 w-full max-w-sm shadow-2xl">
            <CartPanel
              items={cart}
              onUpdateQuantity={updateQuantity}
              onRemove={removeFromCart}
              onClear={() => setCart([])}
              onCheckout={handleCheckout}
              isProcessing={isProcessing}
              onClose={() => setIsCartOpen(false)}
              className="h-full min-h-0 w-full border-l-0"
            />
          </div>
        </div>
      )}

      {/* Modal scontrino stampabile */}
      <ReceiptModal
        open={!!receiptSale}
        sale={receiptSale}
        onClose={() => setReceiptSale(null)}
      />
    </div>
  );
}
