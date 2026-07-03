"use client";

/**
 * Sidebar di navigazione con controllo RBAC.
 * Il Cassiere vede solo POS; il Manager vede tutte le sezioni.
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ShoppingCart,
  Package,
  BarChart3,
  LogOut,
  IceCreamCone,
  AlertTriangle,
  Leaf,
  ClipboardList,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./ThemeToggle";
import type { SessionUser } from "@/types";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: ("CASHIER" | "MANAGER")[];
}

const NAV_ITEMS: NavItem[] = [
  { href: "/pos", label: "Cassa POS", icon: ShoppingCart, roles: ["CASHIER", "MANAGER"] },
  { href: "/inventory", label: "Inventario", icon: Package, roles: ["MANAGER"] },
  { href: "/analytics", label: "Analytics", icon: BarChart3, roles: ["MANAGER"] },
  { href: "/waste-zero", label: "Spreco Zero", icon: Leaf, roles: ["MANAGER"] },
  { href: "/audit-log", label: "Registro Attività", icon: ClipboardList, roles: ["MANAGER"] },
];

interface SidebarProps {
  user: SessionUser;
  lowStockCount?: number;
}

export function Sidebar({ user, lowStockCount = 0 }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const visibleItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(user.role)
  );

  /** Logout: chiama API e reindirizza al login */
  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-[rgb(var(--border))] bg-[rgb(var(--card))]">
      {/* Logo / Brand */}
      <div className="flex items-center gap-3 border-b border-[rgb(var(--border))] p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600">
          <IceCreamCone className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-sm font-bold leading-tight">Gelateria</h1>
          <p className="text-xs text-[rgb(var(--muted-foreground))]">Gestionale PCTO</p>
        </div>
      </div>

      {/* Alert riordino (solo manager) */}
      {user.role === "MANAGER" && lowStockCount > 0 && (
        <div className="mx-3 mt-3 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-900/20 dark:text-red-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            <strong>{lowStockCount}</strong> prodotti sotto soglia
          </span>
        </div>
      )}

      {/* Navigazione */}
      <nav className="flex-1 space-y-1 p-3">
        {visibleItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                active
                  ? "bg-brand-600 text-white shadow-sm"
                  : "text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer: utente + tema + logout */}
      <div className="border-t border-[rgb(var(--border))] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-xs text-[rgb(var(--muted-foreground))]">
              {user.role === "MANAGER" ? "Manager" : "Cassiere"}
            </p>
          </div>
          <ThemeToggle />
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
        >
          <LogOut className="h-4 w-4" />
          Esci
        </button>
      </div>
    </aside>
  );
}
