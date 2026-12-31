CREATE TABLE "workspace_presence" (
    "memberId" TEXT NOT NULL,
    "tabId" TEXT NOT NULL,
    "lastSeenAt" TIMESTAMPTZ(3) NOT NULL,
    "lastActiveAt" TIMESTAMPTZ(3) NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "workspace_presence_pkey" PRIMARY KEY ("memberId", "tabId")
);
CREATE INDEX "workspace_presence_lastSeenAt_idx" ON "workspace_presence"("lastSeenAt");
