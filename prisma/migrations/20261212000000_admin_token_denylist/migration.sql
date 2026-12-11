CREATE TABLE IF NOT EXISTS "revoked_admin_tokens" (
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "revoked_admin_tokens_pkey" PRIMARY KEY ("tokenHash")
);
