-- CreateTable
CREATE TABLE "deleted_blog_slugs" (
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deleted_blog_slugs_pkey" PRIMARY KEY ("slug")
);
