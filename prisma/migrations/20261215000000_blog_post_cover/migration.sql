-- AlterTable: cover image URL/path for blog cards (empty = generated fallback)
ALTER TABLE "blog_posts" ADD COLUMN "cover" TEXT NOT NULL DEFAULT '';
