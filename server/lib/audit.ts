import type { PrismaClient } from "../generated/prisma-v3";

export async function writeAudit(
  prisma: PrismaClient,
  input: {
    adminId?: string | null;
    action: string;
    entity: string;
    entityId?: string | null;
    meta?: unknown;
    ip?: string | null;
  },
) {
  await prisma.auditLog.create({
    data: {
      adminId: input.adminId ?? undefined,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? undefined,
      meta: input.meta === undefined ? undefined : JSON.stringify(input.meta),
      ip: input.ip ?? undefined,
    },
  });
}
