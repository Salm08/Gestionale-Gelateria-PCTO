"use client";

/**
 * Dashboard Business Intelligence (AVANZATO).
 * Grafici dinamici: vendite giornaliere, top prodotti, picchi orari, pagamenti.
 */
import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, Badge, Button } from "@/components/ui";
import { formatCurrency } from "@/lib/utils";
import type { AnalyticsData } from "@/types";
import {
  TrendingUp,
  ShoppingCart,
  Receipt,
  AlertTriangle,
  Download,
  RefreshCw,
} from "lucide-react";
import { exportInventoryPDF, exportSalesPDF } from "@/lib/export";

const CHART_COLORS = ["#d946ef", "#60a5fa", "#fbbf24", "#34d399", "#f87171", "#a78bfa", "#fb923c", "#2dd4bf"];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    const res = await fetch("/api/analytics");
    setData(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  /** Scarica CSV via link diretto all'API */
  const downloadCSV = (type: "inventory" | "sales") => {
    window.open(`/api/export?type=${type}&format=csv`, "_blank");
  };

  /** Genera PDF lato client con jspdf */
  const downloadPDF = async (type: "inventory" | "sales") => {
    const res = await fetch(`/api/export?type=${type}&format=pdf`);
    const json = await res.json();
    if (type === "inventory") await exportInventoryPDF(json);
    else await exportSalesPDF(json);
  };

  if (loading || !data) {
    return (
      <div className="flex h-full items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  const paymentLabels: Record<string, string> = {
    CASH: "Contanti",
    CARD: "Carta",
  };

  return (
    <div className="p-6">
      {/* Header con export */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Business Intelligence</h1>
          <p className="text-sm text-[rgb(var(--muted-foreground))]">
            Analisi vendite — ultimi 7 giorni
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => downloadCSV("sales")}>
            <Download className="h-4 w-4" /> Vendite CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => downloadPDF("sales")}>
            <Download className="h-4 w-4" /> Vendite PDF
          </Button>
          <Button variant="secondary" size="sm" onClick={() => downloadCSV("inventory")}>
            <Download className="h-4 w-4" /> Inventario CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => downloadPDF("inventory")}>
            <Download className="h-4 w-4" /> Inventario PDF
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 dark:bg-green-900/30">
            <TrendingUp className="h-6 w-6 text-green-600" />
          </div>
          <div>
            <p className="text-xs text-[rgb(var(--muted-foreground))]">Fatturato</p>
            <p className="text-xl font-bold">{formatCurrency(data.totals.revenue)}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/30">
            <ShoppingCart className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-[rgb(var(--muted-foreground))]">Vendite</p>
            <p className="text-xl font-bold">{data.totals.salesCount}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-900/30">
            <Receipt className="h-6 w-6 text-purple-600" />
          </div>
          <div>
            <p className="text-xs text-[rgb(var(--muted-foreground))]">Scontrino Medio</p>
            <p className="text-xl font-bold">{formatCurrency(data.totals.avgTicket)}</p>
          </div>
        </Card>
      </div>

      {/* Grafici — riga 1 */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Andamento vendite */}
        <Card>
          <h3 className="mb-4 font-semibold">Andamento Vendite Giornaliere</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data.salesByDay}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11 }}
                tickFormatter={(d) =>
                  new Date(d).toLocaleDateString("it-IT", {
                    day: "2-digit",
                    month: "short",
                  })
                }
              />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(value: number) => formatCurrency(value)}
                labelFormatter={(d) =>
                  new Date(d).toLocaleDateString("it-IT")
                }
              />
              <Line
                type="monotone"
                dataKey="total"
                stroke="#d946ef"
                strokeWidth={2}
                dot={{ fill: "#d946ef", r: 4 }}
                name="Fatturato"
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Top prodotti */}
        <Card>
          <h3 className="mb-4 font-semibold">Prodotti Più Venduti</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.topProducts} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 10 }}
                width={120}
              />
              <Tooltip />
              <Bar dataKey="quantity" name="Quantità" radius={[0, 4, 4, 0]}>
                {data.topProducts.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Grafici — riga 2 */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Picchi orari */}
        <Card>
          <h3 className="mb-4 font-semibold">Picchi Orari Vendite</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.salesByHour.filter((h) => h.count > 0)}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis
                dataKey="hour"
                tick={{ fontSize: 11 }}
                tickFormatter={(h) => `${h}:00`}
              />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                labelFormatter={(h) => `${h}:00 - ${h + 1}:00`}
              />
              <Bar dataKey="count" fill="#60a5fa" name="N° Vendite" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Breakdown pagamenti */}
        <Card>
          <h3 className="mb-4 font-semibold">Metodi di Pagamento</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={data.paymentBreakdown.map((p) => ({
                  ...p,
                  name: paymentLabels[p.method] || p.method,
                }))}
                dataKey="count"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label={({ name, percent }) =>
                  `${name} ${(percent * 100).toFixed(0)}%`
                }
              >
                {data.paymentBreakdown.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Alert prodotti sotto soglia */}
      {data.lowStockProducts.length > 0 && (
        <Card className="border-red-200 dark:border-red-800">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            <h3 className="font-semibold text-red-700 dark:text-red-400">
              Prodotti da Riordinare
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {data.lowStockProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg bg-red-50 p-3 dark:bg-red-900/20"
              >
                <div>
                  <p className="text-sm font-medium">{p.name}</p>
                  <Badge color={p.category.color}>{p.category.name}</Badge>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-red-600">{p.quantity}</p>
                  <p className="text-xs text-red-500">min: {p.minQuantity}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
