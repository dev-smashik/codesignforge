-- CreateTable
CREATE TABLE "authors" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT '',
    "bio" TEXT NOT NULL DEFAULT '',
    "image" TEXT NOT NULL DEFAULT '',
    "website" TEXT NOT NULL DEFAULT '',
    "socials" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "authors_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "authors_slug_key" ON "authors"("slug");

-- AlterTable
ALTER TABLE "blog_posts"
    ADD COLUMN "authorId" TEXT,
    ADD COLUMN "seoTitle" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "metaDescription" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "primaryKeyword" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "secondaryKeywords" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "searchIntent" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "reviewer" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "lastReviewedAt" TIMESTAMPTZ(3);

-- CreateIndex
CREATE INDEX "blog_posts_authorId_idx" ON "blog_posts"("authorId");

-- AddForeignKey
ALTER TABLE "blog_posts" ADD CONSTRAINT "blog_posts_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "authors"("id") ON DELETE SET NULL ON UPDATE CASCADE;
