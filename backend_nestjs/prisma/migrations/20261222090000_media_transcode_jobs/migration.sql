CREATE TYPE "MediaTranscodeState" AS ENUM ('queued', 'submitting', 'submitted', 'succeeded', 'failed');

CREATE TABLE "media_transcode_jobs" (
    "assetId" UUID NOT NULL,
    "state" "MediaTranscodeState" NOT NULL DEFAULT 'queued',
    "sourceKey" TEXT NOT NULL,
    "sourceEtag" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "extension" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerId" TEXT,
    "nextRunAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "media_transcode_jobs_pkey" PRIMARY KEY ("assetId"),
    CONSTRAINT "media_transcode_jobs_assetId_fkey" FOREIGN KEY ("assetId")
        REFERENCES "media_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "media_transcode_jobs_state_nextRunAt_idx" ON "media_transcode_jobs"("state", "nextRunAt");
