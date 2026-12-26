ALTER TABLE "team_members" ADD COLUMN "totpSecret" TEXT;
ALTER TABLE "team_members" ADD COLUMN "totpEnabled" BOOLEAN NOT NULL DEFAULT false;
