CREATE TABLE "website_content" (
  "id" TEXT NOT NULL,
  "content" JSONB NOT NULL,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "website_content_pkey" PRIMARY KEY ("id")
);
