import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';

const globalForDb = globalThis as unknown as { prisma?: PrismaClient };

function createDb(): PrismaClient {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
  return new PrismaClient({ adapter });
}

export const db: PrismaClient = globalForDb.prisma ??= createDb();