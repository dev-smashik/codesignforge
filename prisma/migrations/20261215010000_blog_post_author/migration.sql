-- AlterTable: optional author display name (empty = fall back to Codesign Forge Team)
ALTER TABLE "blog_posts" ADD COLUMN "author" TEXT NOT NULL DEFAULT '';
