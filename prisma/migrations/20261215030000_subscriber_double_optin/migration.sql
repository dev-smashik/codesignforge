-- AlterTable: double opt-in for newsletter subscribers. Existing rows are
-- treated as confirmed; new signups start pending until the emailed token
-- is redeemed. Only the SHA-256 hash of the token is stored.
ALTER TABLE "notification_subscribers" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'confirmed';
ALTER TABLE "notification_subscribers" ADD COLUMN "tokenHash" TEXT;
ALTER TABLE "notification_subscribers" ADD COLUMN "tokenExpiresAt" TIMESTAMPTZ(3);
ALTER TABLE "notification_subscribers" ADD COLUMN "confirmedAt" TIMESTAMPTZ(3);

-- CreateIndex
CREATE UNIQUE INDEX "notification_subscribers_tokenHash_key" ON "notification_subscribers"("tokenHash");
