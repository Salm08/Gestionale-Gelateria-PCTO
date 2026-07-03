"use client";

/**
 * Pagina Login — Autenticazione simulata RBAC (AVANZATO).
 * Credenziali demo precompilate per facilità di test PCTO.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Card } from "@/components/ui";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { DEMO_CREDENTIALS } from "@/lib/constants";
import { IceCreamCone, LogIn, User, Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  /** Login via API — crea cookie sessione e redirect per ruolo */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      router.push(data.redirectTo);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore login");
    } finally {
      setLoading(false);
    }
  };

  /** Quick login con credenziali demo */
  const quickLogin = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-purple-50 p-4 dark:from-slate-900 dark:via-slate-900 dark:to-brand-950">
      {/* Toggle tema in alto a destra */}
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md animate-fade-in">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 shadow-lg">
            <IceCreamCone className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold">Gelateria Gestionale</h1>
          <p className="text-sm text-[rgb(var(--muted-foreground))]">
            Progetto PCTO — Gestione Attività Commerciale
          </p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
                <User className="h-3.5 w-3.5" /> Username
              </label>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Inserisci username"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
                <Lock className="h-3.5 w-3.5" /> Password
              </label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Inserisci password"
                required
              />
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 p-2 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              <LogIn className="h-4 w-4" />
              {loading ? "Accesso in corso..." : "Accedi"}
            </Button>
          </form>

          {/* Credenziali demo */}
          <div className="mt-6 border-t border-[rgb(var(--border))] pt-4">
            <p className="mb-3 text-center text-xs text-[rgb(var(--muted-foreground))]">
              Credenziali demo — clicca per precompilare
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_CREDENTIALS.map((cred) => (
                <button
                  key={cred.username}
                  type="button"
                  onClick={() => quickLogin(cred.username, cred.password)}
                  className="rounded-lg border border-[rgb(var(--border))] p-3 text-left transition-all hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/20"
                >
                  <p className="text-sm font-medium">{cred.role}</p>
                  <p className="text-xs text-[rgb(var(--muted-foreground))]">
                    {cred.username}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
