"use client";

/**
 * Pagina Inventario — CRUD prodotti (CORE + soglie riordino AVANZATO).
 * Accessibile solo al Manager (controllo RBAC nel layout/API).
 */
import { useCallback, useEffect, useState } from "react";
import { Button, Input, Modal, Badge, Card } from "@/components/ui";
import { formatCurrency, isLowStock, toDateTimeLocalValue, formatDateTime, isWithinNextDays } from "@/lib/utils";
import type { ProductWithCategory, Category } from "@/types";
import {
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
  RefreshCw,
  Search,
} from "lucide-react";

interface ProductFormData {
  name: string;
  description: string;
  imageUrl: string;
  price: string;
  quantity: string;
  minQuantity: string;
  categoryId: string;
  expiresAt: string;
}

const emptyForm: ProductFormData = {
  name: "",
  description: "",
  imageUrl: "",
  price: "",
  quantity: "0",
  minQuantity: "5",
  categoryId: "",
  expiresAt: "",
};

export default function InventoryPage() {
  const [products, setProducts] = useState<ProductWithCategory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormData>(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    const [prodRes, catRes] = await Promise.all([
      fetch("/api/products"),
      fetch("/api/categories"),
    ]);
    setProducts(await prodRes.json());
    setCategories(await catRes.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.name.toLowerCase().includes(search.toLowerCase())
  );

  const lowStockCount = products.filter((p) =>
    isLowStock(p.quantity, p.minQuantity)
  ).length;

  /** Apre modal per nuovo prodotto o modifica esistente */
  const openForm = (product?: ProductWithCategory) => {
    if (product) {
      setEditingId(product.id);
      setForm({
        name: product.name,
        description: product.description || "",
        imageUrl: product.imageUrl || "",
        price: String(product.price),
        quantity: String(product.quantity),
        minQuantity: String(product.minQuantity),
        categoryId: product.categoryId,
        expiresAt: product.expiresAt ? toDateTimeLocalValue(product.expiresAt) : "",
      });
    } else {
      setEditingId(null);
      setForm({ ...emptyForm, categoryId: categories[0]?.id || "" });
    }
    setModalOpen(true);
  };

  /** Salva prodotto (POST nuovo o PUT esistente) */
  const handleSave = async () => {
    setSaving(true);
    try {
      const url = editingId ? `/api/products/${editingId}` : "/api/products";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          expiresAt: form.expiresAt || null,
          imageUrl: form.imageUrl || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error);
      }

      setModalOpen(false);
      await fetchData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Errore salvataggio");
    } finally {
      setSaving(false);
    }
  };

  /** Elimina prodotto con conferma */
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Eliminare "${name}"?`)) return;
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    await fetchData();
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Gestione Inventario</h1>
          <p className="text-sm text-[rgb(var(--muted-foreground))]">
            {products.length} prodotti ·{" "}
            {lowStockCount > 0 && (
              <span className="text-red-500">
                {lowStockCount} sotto soglia riordino
              </span>
            )}
          </p>
        </div>
        <Button onClick={() => openForm()}>
          <Plus className="h-4 w-4" />
          Nuovo Prodotto
        </Button>
      </div>

      {/* Alert riordino globale */}
      {lowStockCount > 0 && (
        <Card className="mb-4 flex items-center gap-3 border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          <div>
            <p className="text-sm font-medium text-red-700 dark:text-red-400">
              Attenzione: {lowStockCount} prodotti sotto la soglia di riordino
            </p>
            <p className="text-xs text-red-600 dark:text-red-500">
              Verifica le scorte e procedi al riapprovvigionamento
            </p>
          </div>
        </Card>
      )}

      {/* Barra ricerca */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[rgb(var(--muted-foreground))]" />
        <Input
          placeholder="Cerca prodotto o categoria..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Tabella prodotti */}
      <div className="overflow-x-auto rounded-xl border border-[rgb(var(--border))]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--muted))]">
              <th className="px-4 py-3 text-left font-medium">Prodotto</th>
              <th className="px-4 py-3 text-left font-medium">Categoria</th>
              <th className="px-4 py-3 text-right font-medium">Prezzo</th>
              <th className="px-4 py-3 text-right font-medium">Quantità</th>
              <th className="px-4 py-3 text-right font-medium">Soglia Min.</th>
              <th className="px-4 py-3 text-left font-medium">Scadenza</th>
              <th className="px-4 py-3 text-right font-medium">Azioni</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => {
              const low = isLowStock(product.quantity, product.minQuantity);
              return (
                <tr
                  key={product.id}
                  className="border-b border-[rgb(var(--border))] transition-colors hover:bg-[rgb(var(--muted))]/50"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-10 w-10 rounded-lg bg-white object-contain p-1 ring-1 ring-[rgb(var(--border))]"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[rgb(var(--muted))] text-[10px] font-semibold text-[rgb(var(--muted-foreground))]">
                          N/A
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{product.name}</span>
                        {low && (
                          <Badge variant="danger">
                            <AlertTriangle className="h-3 w-3" />
                            Riordino
                          </Badge>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge color={product.category.color}>
                      {product.category.name}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(product.price)}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-medium ${
                      low ? "text-red-500" : ""
                    }`}
                  >
                    {product.quantity}
                  </td>
                  <td className="px-4 py-3 text-right text-[rgb(var(--muted-foreground))]">
                    {product.minQuantity}
                  </td>
                  <td className="px-4 py-3 text-left">
                    {product.expiresAt ? (
                      <div className="flex items-center gap-2">
                        <span>{formatDateTime(product.expiresAt)}</span>
                        {isWithinNextDays(product.expiresAt, 2) && (
                          <Badge variant="warning">Vicina</Badge>
                        )}
                      </div>
                    ) : (
                      <span className="text-[rgb(var(--muted-foreground))]">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => openForm(product)}
                        className="rounded p-1.5 hover:bg-[rgb(var(--muted))]"
                        title="Modifica"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(product.id, product.name)}
                        className="rounded p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="Elimina"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal form prodotto */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Modifica Prodotto" : "Nuovo Prodotto"}
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium">Nome *</label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Es. Coppetta 2 Gusti"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Descrizione</label>
            <Input
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Foto da link</label>
              <Input
                type="url"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Carica da dispositivo</label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    setForm((prev) => ({ ...prev, imageUrl: String(reader.result || "") }));
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </div>
          </div>
          {form.imageUrl && (
            <div className="rounded-xl border border-[rgb(var(--border))] p-3">
              <p className="mb-2 text-xs font-medium text-[rgb(var(--muted-foreground))]">
                Anteprima foto
              </p>
              <img
                src={form.imageUrl}
                alt="Anteprima prodotto"
                className="h-40 w-full rounded-lg bg-white object-contain p-2"
              />
              <div className="mt-2 flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setForm({ ...form, imageUrl: "" })}
                >
                  Rimuovi foto
                </Button>
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Prezzo (€) *</label>
              <Input
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Categoria *</label>
              <select
                value={form.categoryId}
                onChange={(e) =>
                  setForm({ ...form, categoryId: e.target.value })
                }
                className="input-field"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Quantità</label>
              <Input
                type="number"
                value={form.quantity}
                onChange={(e) =>
                  setForm({ ...form, quantity: e.target.value })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Soglia Riordino
              </label>
              <Input
                type="number"
                value={form.minQuantity}
                onChange={(e) =>
                  setForm({ ...form, minQuantity: e.target.value })
                }
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Data di Scadenza (opzionale)
            </label>
            <Input
              type="datetime-local"
              value={form.expiresAt}
              onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Annulla
            </Button>
            <Button onClick={handleSave} disabled={saving || !form.name}>
              {saving ? "Salvataggio..." : "Salva"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
