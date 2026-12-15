-- AlterTable: optional author avatar URL/path (empty = initials/no avatar)
ALTER TABLE "blog_posts" ADD COLUMN "authorImage" TEXT NOT NULL DEFAULT '';
