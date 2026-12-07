import type { Prisma } from '@prisma/client';
import type { Request } from 'express';
import { prisma } from './prisma.js';

export async function recordAdminAuditLog(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  req?: Request;
}): Promise<void> {
  try {
    await prisma.adminAuditLog.create({
      data: {
        actorId: params.actorId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        details: (params.details ?? {}) as Prisma.InputJsonValue,
        ipAddress: params.req?.ip ?? null,
      },
    });
  } catch (error) {
    console.error('Failed to record admin audit log:', error);
  }
}
