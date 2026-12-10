CREATE TABLE "media_images" (
  "assetId" UUID PRIMARY KEY REFERENCES "media_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "contentType" TEXT NOT NULL,
  "bytes" BYTEA NOT NULL
);
