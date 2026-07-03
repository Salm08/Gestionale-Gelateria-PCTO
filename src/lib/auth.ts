/**
 * Autenticazione simulata basata su cookie HTTP-only.
 * RBAC: CASHIER → solo POS | MANAGER → accesso completo
 *
 * NOTA PCTO: le password sono in chiaro nel DB per semplicità didattica.
 * In produzione usare bcrypt + JWT o NextAuth con provider OAuth.
 */
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import type { SessionUser, UserRole } from "@/types";

const SESSION_COOKIE = "gelateria_session";
const SESSION_MAX_AGE = 60 * 60 * 8; // 8 ore

/**
 * Crea una sessione dopo login riuscito.
 * Serializza i dati utente in un cookie base64 (simulazione, non JWT firmato).
 */
export async function createSession(user: SessionUser): Promise<void> {
  const payload = Buffer.from(JSON.stringify(user)).toString("base64");
  cookies().set(SESSION_COOKIE, payload, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

/** Elimina il cookie di sessione (logout) */
export async function destroySession(): Promise<void> {
  cookies().delete(SESSION_COOKIE);
}

/**
 * Legge la sessione corrente dal cookie.
 * Ritorna null se assente o malformato.
 */
export async function getSession(): Promise<SessionUser | null> {
  const cookie = cookies().get(SESSION_COOKIE);
  if (!cookie?.value) return null;

  try {
    const user = JSON.parse(
      Buffer.from(cookie.value, "base64").toString("utf-8")
    ) as SessionUser;
    return user;
  } catch {
    return null;
  }
}

/**
 * Autentica username/password contro il database.
 * Ritorna l'utente senza password se valido, altrimenti null.
 */
export async function authenticateUser(
  username: string,
  password: string
): Promise<SessionUser | null> {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || user.password !== password) return null;

  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role as UserRole,
  };
}

/** Verifica se l'utente ha ruolo Manager */
export function isManager(user: SessionUser): boolean {
  return user.role === "MANAGER";
}

/** Route consentite per ruolo */
export const ROUTE_PERMISSIONS: Record<string, UserRole[]> = {
  "/pos": ["CASHIER", "MANAGER"],
  "/inventory": ["MANAGER"],
  "/analytics": ["MANAGER"],
  "/waste-zero": ["MANAGER"],
  "/audit-log": ["MANAGER"],
};

/** Controlla se un ruolo può accedere a una route */
export function canAccessRoute(role: UserRole, pathname: string): boolean {
  const allowed = ROUTE_PERMISSIONS[pathname];
  if (!allowed) return true; // route pubbliche (login)
  return allowed.includes(role);
}

/** Redirect di default post-login in base al ruolo */
export function getDefaultRoute(role: UserRole): string {
  return role === "MANAGER" ? "/analytics" : "/pos";
}
