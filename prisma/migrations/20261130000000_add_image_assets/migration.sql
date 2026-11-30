CREATE TABLE "image_assets" (
  "id" VARCHAR(36) NOT NULL,
  "fileName" VARCHAR(120) NOT NULL,
  "mimeType" VARCHAR(32) NOT NULL,
  "data" BYTEA NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "image_assets_pkey" PRIMARY KEY ("id")
);
