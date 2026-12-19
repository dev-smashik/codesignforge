-- AlterTable
ALTER TABLE "blog_posts" ADD COLUMN "draftExpiresAt" TIMESTAMPTZ(3);

-- CreateIndex
CREATE INDEX "blog_posts_draftExpiresAt_idx" ON "blog_posts"("draftExpiresAt");
