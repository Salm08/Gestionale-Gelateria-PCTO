import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, isManager } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || !isManager(session)) {
    return NextResponse.json({ error: "Accesso negato" }, { status: 403 });
  }

  const logs = await prisma.activityLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 250,
  });

  return NextResponse.json(
    logs.map((log) => ({
      ...log,
      createdAt: log.createdAt.toISOString(),
    }))
  );
}