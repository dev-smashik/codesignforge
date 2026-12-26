CREATE TABLE "team_assets" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "resource" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "data" BYTEA NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "team_assets_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "team_assets_createdAt_idx" ON "team_assets"("createdAt");
