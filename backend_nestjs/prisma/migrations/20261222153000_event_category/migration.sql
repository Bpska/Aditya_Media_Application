BEGIN;

ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'Jatra Event';
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "description" TEXT;
CREATE INDEX IF NOT EXISTS "events_category_idx" ON "events"("category");

COMMIT;
