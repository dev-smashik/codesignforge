CREATE TABLE "team_owner_profiles" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL DEFAULT 'Main Admin',
  "bio" TEXT NOT NULL DEFAULT '',
  "jobTitle" TEXT NOT NULL DEFAULT '',
  "avatar" TEXT NOT NULL DEFAULT '',
  CONSTRAINT "team_owner_profiles_pkey" PRIMARY KEY ("id")
);
