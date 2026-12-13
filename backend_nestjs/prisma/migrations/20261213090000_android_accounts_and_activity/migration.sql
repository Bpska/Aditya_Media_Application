CREATE TABLE "android_account_devices" (
  "deviceHash" TEXT PRIMARY KEY,
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "android_account_devices_userId_idx" ON "android_account_devices"("userId");

CREATE TABLE "article_likes" (
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "articleId" UUID NOT NULL REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("userId", "articleId")
);
CREATE INDEX "article_likes_articleId_idx" ON "article_likes"("articleId");

CREATE TABLE "short_bookmarks" (
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "shortId" UUID NOT NULL REFERENCES "jatra_shorts"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("userId", "shortId")
);
