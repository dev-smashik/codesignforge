ALTER TABLE "team_sessions" ADD COLUMN "totpVerified" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "team_revisions" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;
CREATE INDEX "team_sessions_expiresAt_idx" ON "team_sessions"("expiresAt");
CREATE INDEX "team_reset_tokens_expiresAt_idx" ON "team_reset_tokens"("expiresAt");
