CREATE TABLE "smtp_configuration" (
  "id" VARCHAR(32) NOT NULL,
  "host" VARCHAR(255) NOT NULL,
  "port" INTEGER NOT NULL,
  "username" VARCHAR(254) NOT NULL,
  "fromAddress" VARCHAR(254) NOT NULL,
  "encryptedPassword" TEXT NOT NULL,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "smtp_configuration_pkey" PRIMARY KEY ("id")
);
