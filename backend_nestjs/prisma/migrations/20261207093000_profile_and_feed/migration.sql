CREATE TYPE "ArticleKind" AS ENUM ('blog', 'post');
ALTER TABLE "articles" ADD COLUMN "kind" "ArticleKind" NOT NULL DEFAULT 'blog';
ALTER TABLE "users"
  ADD COLUMN "darkThemeEnabled" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN "nightModeEnabled" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN "notificationsEnabled" BOOLEAN NOT NULL DEFAULT TRUE;
