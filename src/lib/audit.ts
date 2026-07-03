import type { Prisma, PrismaClient } from "@prisma/client";

type DbClient = PrismaClient | Prisma.TransactionClient;

interface ActivityLogInput {
  actorName: string;
  actorRole: string;
  actionType: string;
  details: string;
  entityType?: string | null;
  entityId?: string | null;
}

/**
 * Scrive una riga di audit log. La usiamo per tracciare operazioni critiche:
 * login, vendita, modifiche inventario, sconti Spreco Zero.
 */
export async function logActivity(
  db: DbClient,
  input: ActivityLogInput
): Promise<void> {
  await db.activityLog.create({
    data: {
      actorName: input.actorName,
      actorRole: input.actorRole,
      actionType: input.actionType,
      details: input.details,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
    },
  });
}

export type ActivityLogDb = PrismaClient | Prisma.TransactionClient;