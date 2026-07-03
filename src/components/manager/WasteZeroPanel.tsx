"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card } from "@/components/ui";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { WasteZeroCandidate } from "@/types";
import { Leaf, RefreshCw, Sparkles, TimerReset } from "lucide-react";

type WasteZeroResponse = {
  candidates: WasteZeroCandidate[];
  totals: { count: number; expiryCount: number; endOfShiftCount: number };
};

export function WasteZeroPanel() {
  const [data, setData] = useState<WasteZeroResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    const res = await fetch("/api/waste-zero");
    const json = (await res.json()) as WasteZeroResponse;
    setData(json);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const candidates = data?.candidates ?? [];

  const grouped = useMemo(() => {
    const expiry = candidates.filter((item) => item.reason === "SCADENZA");
    const shift = candidates.filter((item) => item.reason === "FINE_TURNO");
    return { expiry, shift };
  }, [candidates]);

  const activateDiscount = async () => {
    setProcessing(true);
    try {
      const res = await fetch("/api/waste-zero", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discountPercent: 50 }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Errore attivazione sconto");

      toast.success(`Sconto Svuota-Frigo attivato su ${json.updatedCount} prodotti`);
      await fetchData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Errore inatteso");
    } finally {
      setProcessing(false);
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
    <div className="p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-900/20 dark:text-brand-300">
            <Leaf className="h-3.5 w-3.5" /> Spreco Zero
          </div>
          <h1 className="text-2xl font-bold">Modulo Spreco Zero</h1>
          <p className="text-sm text-[rgb(var(--muted-foreground))]">
            Scanner automatico di prodotti vicini alla scadenza o rimasti invenduti a fine turno.
          </p>
        </div>
        <Button onClick={activateDiscount} disabled={processing || candidates.length === 0}>
          <Sparkles className="h-4 w-4" />
          {processing ? "Attivazione..." : "Attiva Sconto Svuota-Frigo"}
        </Button>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs text-[rgb(var(--muted-foreground))]">Prodotti candidati</p>
          <p className="mt-1 text-2xl font-bold">{data?.totals.count ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs text-[rgb(var(--muted-foreground))]">Vicini alla scadenza</p>
          <p className="mt-1 text-2xl font-bold">{data?.totals.expiryCount ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs text-[rgb(var(--muted-foreground))]">Fine turno / invenduti</p>
          <p className="mt-1 text-2xl font-bold">{data?.totals.endOfShiftCount ?? 0}</p>
        </Card>
      </div>

      {candidates.length === 0 ? (
        <Card className="text-center">
          <TimerReset className="mx-auto mb-3 h-10 w-10 text-[rgb(var(--muted-foreground))]" />
          <h2 className="text-lg font-semibold">Nessun prodotto da scontare</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
            Tutto l'inventario è al momento fuori dalla finestra Spreco Zero.
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              Scadenza ravvicinata
            </h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {grouped.expiry.map((item) => (
                <Card key={item.id} className="flex items-center justify-between gap-4">
                  <div>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <Badge color={item.category.color}>{item.category.name}</Badge>
                      <Badge variant="warning">Scade tra {item.daysToExpiry ?? 0} gg</Badge>
                    </div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-xs text-[rgb(var(--muted-foreground))]">
                      Scadenza: {item.expiresAt ? formatDateTime(item.expiresAt) : "n/d"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-[rgb(var(--muted-foreground))] line-through">
                      {formatCurrency(item.originalPrice)}
                    </p>
                    <p className="text-xl font-bold text-brand-600">{formatCurrency(item.discountedPrice)}</p>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              Fine turno / invenduti
            </h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {grouped.shift.map((item) => (
                <Card key={item.id} className="flex items-center justify-between gap-4">
                  <div>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <Badge color={item.category.color}>{item.category.name}</Badge>
                      <Badge variant="danger">Fine turno</Badge>
                    </div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-xs text-[rgb(var(--muted-foreground))]">
                      In magazzino dal: {formatDateTime(item.inventoryDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-[rgb(var(--muted-foreground))] line-through">
                      {formatCurrency(item.originalPrice)}
                    </p>
                    <p className="text-xl font-bold text-brand-600">{formatCurrency(item.discountedPrice)}</p>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}