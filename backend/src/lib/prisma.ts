import { PrismaClient } from '@prisma/client';
import { env } from '../config/env.js';

declare global {
  var __hvPrisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__hvPrisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalThis.__hvPrisma = prisma;
}

export type DatabaseHealth = 'connected' | 'unconfigured' | 'unreachable';

export async function checkDatabaseHealth(): Promise<DatabaseHealth> {
  if (!env.DATABASE_URL) {
    return 'unconfigured';
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    return 'connected';
  } catch {
    return 'unreachable';
  }
}
