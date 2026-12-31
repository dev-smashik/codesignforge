CREATE TABLE "admin_login_events" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT,
    "ipAddress" VARCHAR(45) NOT NULL,
    "userAgent" VARCHAR(512) NOT NULL,
    "device" VARCHAR(120) NOT NULL,
    "location" VARCHAR(160) NOT NULL DEFAULT '',
    "status" VARCHAR(24) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3),
    "lastSeenAt" TIMESTAMPTZ(3),
    "revokedAt" TIMESTAMPTZ(3),
    CONSTRAINT "admin_login_events_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "admin_login_events_tokenHash_key" ON "admin_login_events"("tokenHash");
CREATE INDEX "admin_login_events_createdAt_idx" ON "admin_login_events"("createdAt");
CREATE INDEX "admin_login_events_ipAddress_createdAt_idx" ON "admin_login_events"("ipAddress", "createdAt");
CREATE TABLE "admin_blocked_ips" (
    "ipAddress" VARCHAR(45) NOT NULL,
    "note" VARCHAR(200) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "admin_blocked_ips_pkey" PRIMARY KEY ("ipAddress")
);
CREATE TABLE "admin_security_settings" (
    "id" VARCHAR(32) NOT NULL,
    "notifyOnLogin" BOOLEAN NOT NULL DEFAULT false,
    "notificationEmail" VARCHAR(254) NOT NULL DEFAULT 'hello@codesignforge.com',
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "admin_security_settings_pkey" PRIMARY KEY ("id")
);
