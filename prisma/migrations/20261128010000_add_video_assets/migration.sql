CREATE TABLE "video_assets" (
  "id" VARCHAR(36) NOT NULL,
  "fileName" VARCHAR(120) NOT NULL,
  "mimeType" VARCHAR(64) NOT NULL,
  "data" BYTEA NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "video_assets_pkey" PRIMARY KEY ("id")
);
