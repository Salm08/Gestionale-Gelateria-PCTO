"use client";

/**
 * Griglia prodotti POS — filtrabile per categoria.
 * Click su prodotto → aggiunge al carrello.
 */
import { Badge, Card } from "@/components/ui";
import { formatCurrency, isLowStock } from "@/lib/utils";
import type { ProductWithCategory, Category } from "@/types";
import { AlertTriangle, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductGridProps {
  products: ProductWithCategory[];
  categories: Category[];
  selectedCategory: string | null;
  onCategoryChange: (id: string | null) => void;
  onAddToCart: (product: ProductWithCategory) => void;
}

export function ProductGrid({
  products,
  categories,
  selectedCategory,
  onCategoryChange,
  onAddToCart,
}: ProductGridProps) {
  const filtered = selectedCategory
    ? products.filter((p) => p.categoryId === selectedCategory)
    : products;

  return (
    <div className="flex flex-col gap-4">
      {/* Filtri categorie */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onCategoryChange(null)}
          className={cn(
            "min-h-11 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 touch-manipulation",
            !selectedCategory
              ? "bg-brand-600 text-white shadow-sm"
              : "bg-[rgb(var(--muted))] hover:bg-brand-100 dark:hover:bg-brand-900/30"
          )}
        >
          Tutti
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onCategoryChange(cat.id)}
            className={cn(
              "min-h-11 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 touch-manipulation",
              selectedCategory === cat.id
                ? "text-white shadow-sm"
                : "bg-[rgb(var(--muted))] hover:opacity-80"
            )}
            style={
              selectedCategory === cat.id
                ? { backgroundColor: cat.color }
                : undefined
            }
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Griglia prodotti */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {filtered.map((product) => {
          const outOfStock = product.quantity === 0;
          const lowStock = isLowStock(product.quantity, product.minQuantity);
          const hasWasteZeroDiscount = product.wasteZeroDiscountActive && product.basePrice > product.price;

          return (
            <Card
              key={product.id}
              hover={!outOfStock}
              className={cn(
                "relative animate-fade-in p-4 transition-all duration-200 sm:p-5",
                outOfStock && "opacity-50 cursor-not-allowed"
              )}
            >
              <button
                disabled={outOfStock}
                onClick={() => onAddToCart(product)}
                className="flex min-h-40 w-full flex-col items-start gap-3 rounded-lg text-left touch-manipulation"
              >
                <div className="w-full overflow-hidden rounded-xl bg-[rgb(var(--muted))]">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-32 w-full object-contain p-2 transition-transform duration-300 hover:scale-[1.02]"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-32 w-full items-center justify-center text-xs text-[rgb(var(--muted-foreground))]">
                      Nessuna foto
                    </div>
                  )}
                </div>

                {/* Badge categoria */}
                <Badge color={product.category.color}>
                  {product.category.name}
                </Badge>

                {hasWasteZeroDiscount && (
                  <Badge variant="success">Svuota-Frigo -{product.wasteZeroDiscountPercent}%</Badge>
                )}

                <h3 className="text-sm font-semibold leading-tight">
                  {product.name}
                </h3>

                <div className="flex w-full items-center justify-between gap-3">
                  <div className="flex flex-col">
                    {hasWasteZeroDiscount && (
                      <span className="text-xs text-[rgb(var(--muted-foreground))] line-through">
                        {formatCurrency(product.basePrice)}
                      </span>
                    )}
                    <span className="text-base font-bold text-brand-600 dark:text-brand-400 sm:text-lg">
                      {formatCurrency(product.price)}
                    </span>
                  </div>
                  {!outOfStock && (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white shadow-sm">
                      <Plus className="h-4 w-4" />
                    </span>
                  )}
                </div>

                {/* Indicatori stock */}
                <div className="flex items-center gap-2 text-xs">
                  {outOfStock ? (
                    <Badge variant="danger">Esaurito</Badge>
                  ) : lowStock ? (
                    <span className="badge-low-stock">
                      <AlertTriangle className="h-3 w-3" />
                      {product.quantity} rimasti
                    </span>
                  ) : (
                    <span className="text-[rgb(var(--muted-foreground))]">
                      Disp: {product.quantity}
                    </span>
                  )}
                </div>
              </button>
            </Card>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="py-12 text-center text-[rgb(var(--muted-foreground))]">
          Nessun prodotto in questa categoria
        </p>
      )}
    </div>
  );
}
