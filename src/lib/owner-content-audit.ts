import "server-only";
import type { Prisma } from "@/generated/prisma/client";

export async function ownerContentAudit(tx: Prisma.TransactionClient, action: string, subject: string, before: unknown, after: unknown) {
  const detail = JSON.parse(JSON.stringify({ before, after })) as Prisma.InputJsonValue;
  await tx.teamAuditEvent.create({ data: { actorId: "owner", action, subject, detail } });
}
