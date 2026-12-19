-- AlterTable
ALTER TABLE "blog_posts" ADD COLUMN "deletedAt" TIMESTAMPTZ(3);

-- CreateIndex
CREATE INDEX "blog_posts_deletedAt_idx" ON "blog_posts"("deletedAt");
