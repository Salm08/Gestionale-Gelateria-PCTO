/**
 * POST /api/auth/login — Autenticazione simulata
 * Body: { username, password }
 */
import { NextRequest, NextResponse } from "next/server";
import { authenticateUser, createSession, getDefaultRoute } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/audit";

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username e password obbligatori" },
        { status: 400 }
      );
    }

    const user = await authenticateUser(username, password);
    if (!user) {
      return NextResponse.json(
        { error: "Credenziali non valide" },
        { status: 401 }
      );
    }

    await createSession(user);
    await logActivity(prisma, {
      actorName: user.name,
      actorRole: user.role,
      actionType: "Login",
      details: `Accesso eseguito da ${user.username}`,
      entityType: "User",
      entityId: user.id,
    });

    return NextResponse.json({
      user,
      redirectTo: getDefaultRoute(user.role),
    });
  } catch {
    return NextResponse.json({ error: "Errore server" }, { status: 500 });
  }
}
