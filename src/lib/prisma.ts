import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['error', 'warn'],
  })

// Cache on globalThis in ALL environments (dev and Vercel prod lambdas)
// to prevent multiple PrismaClient instances per hot reload / cold start.
globalForPrisma.prisma = prisma
