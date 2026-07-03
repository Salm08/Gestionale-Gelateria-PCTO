"use client";

/** Toggle tema chiaro / scuro / sistema */
import { useTheme } from "next-themes";
import { Moon, Sun, Monitor } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Evita hydration mismatch: renderizza solo client-side
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="h-9 w-9" />;

  const cycleTheme = () => {
    const order = ["light", "dark", "system"] as const;
    const idx = order.indexOf((theme as typeof order[number]) ?? "system");
    setTheme(order[(idx + 1) % order.length]);
  };

  const Icon =
    theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;

  return (
    <button
      onClick={cycleTheme}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-lg",
        "border border-[rgb(var(--border))] bg-[rgb(var(--card))]",
        "transition-all duration-200 hover:bg-[rgb(var(--muted))] active:scale-95"
      )}
      title={`Tema: ${theme}`}
      aria-label="Cambia tema"
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
