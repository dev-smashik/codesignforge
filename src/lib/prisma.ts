import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function createPrismaClient() {
  const configuredConnectionString = process.env.DATABASE_URL;

  if (!configuredConnectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const connectionUrl = new URL(configuredConnectionString);
  const sslMode = connectionUrl.searchParams.get("sslmode")?.toLowerCase();
  if (sslMode === "prefer" || sslMode === "require" || sslMode === "verify-ca") {
    connectionUrl.searchParams.set("sslmode", "verify-full");
  }

  return new PrismaClient({
    // Bound connection attempts so an unreachable pooler (pooled.db.prisma.io)
    // fails fast instead of hanging a request on the pg default timeout. Keep the
    // pool small: cPanel runs several app processes against one shared database
    // connection limit, and a large pool starves migration/startup connections.
    adapter: new PrismaPg({ connectionString: connectionUrl.toString(), connectionTimeoutMillis: 5_000, max: 3 }),
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
