"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge, Card, Input, Button } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";
import type { ActivityLogEntry } from "@/types";
import { ClipboardList, RefreshCw, Search } from "lucide-react";

export function AuditLogPanel() {
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("");
  const [userFilter, setUserFilter] = useState("");

  const fetchLogs = async () => {
    setLoading(true);
    const res = await fetch("/api/activity-logs");
    const json = (await res.json()) as ActivityLogEntry[];
    setLogs(json);
    setLoading(false);
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filtered = useMemo(() => {
    return logs.filter((log) => {
      const actionMatch = actionFilter ? log.actionType === actionFilter : true;
      const userMatch = userFilter
        ? `${log.actorName} ${log.actorRole}`.toLowerCase().includes(userFilter.toLowerCase())
        : true;
      return actionMatch && userMatch;
    });
  }, [logs, actionFilter, userFilter]);

  const actionTypes = Array.from(new Set(logs.map((log) => log.actionType)));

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
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <ClipboardList className="h-3.5 w-3.5" /> Audit Log
          </div>
          <h1 className="text-2xl font-bold">Registro Attività</h1>
          <p className="text-sm text-[rgb(var(--muted-foreground))]">
            Cronologia delle operazioni importanti, ordinata dalla più recente.
          </p>
        </div>
        <Button variant="secondary" onClick={fetchLogs}>
          <RefreshCw className="h-4 w-4" /> Aggiorna
        </Button>
      </div>

      <Card className="mb-4 grid gap-3 md:grid-cols-3">
        <div className="relative md:col-span-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[rgb(var(--muted-foreground))]" />
          <Input
            placeholder="Filtra per utente o ruolo..."
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="pl-10"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="input-field"
        >
          <option value="">Tutti i tipi di azione</option>
          {actionTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <div className="flex items-center justify-between rounded-lg bg-[rgb(var(--muted))] px-4 py-3 text-sm">
          <span>Totale visibili</span>
          <strong>{filtered.length}</strong>
        </div>
      </Card>

      <div className="overflow-x-auto rounded-xl border border-[rgb(var(--border))]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--muted))]">
              <th className="px-4 py-3 text-left font-medium">Timestamp</th>
              <th className="px-4 py-3 text-left font-medium">Utente</th>
              <th className="px-4 py-3 text-left font-medium">Ruolo</th>
              <th className="px-4 py-3 text-left font-medium">Azione</th>
              <th className="px-4 py-3 text-left font-medium">Dettaglio</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((log) => (
              <tr key={log.id} className="border-b border-[rgb(var(--border))] hover:bg-[rgb(var(--muted))]/50">
                <td className="px-4 py-3 whitespace-nowrap text-[rgb(var(--muted-foreground))]">
                  {formatDateTime(log.createdAt)}
                </td>
                <td className="px-4 py-3 font-medium">{log.actorName}</td>
                <td className="px-4 py-3">
                  <Badge variant={log.actorRole === "MANAGER" ? "success" : "default"}>
                    {log.actorRole}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant="warning">{log.actionType}</Badge>
                </td>
                <td className="px-4 py-3 text-[rgb(var(--muted-foreground))]">
                  {log.details}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && (
        <Card className="mt-4 text-center text-[rgb(var(--muted-foreground))]">
          Nessun log corrisponde ai filtri correnti.
        </Card>
      )}
    </div>
  );
}