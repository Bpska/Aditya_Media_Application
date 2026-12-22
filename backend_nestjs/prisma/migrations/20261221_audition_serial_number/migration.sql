-- Concurrency-safe sequence for human-readable audition serial numbers (e.g. AM-AUD-2026-0001)
CREATE SEQUENCE IF NOT EXISTS "audition_serial_seq" START WITH 1 INCREMENT BY 1;

-- Add nullable column first so existing rows can be backfilled safely
ALTER TABLE "casting_applications" ADD COLUMN IF NOT EXISTS "serialNumber" TEXT;

-- Backfill any existing applications without a serial number
UPDATE "casting_applications"
SET "serialNumber" = 'AM-AUD-' || EXTRACT(YEAR FROM COALESCE("createdAt", NOW()))::INT::TEXT || '-' || LPAD(nextval('audition_serial_seq')::TEXT, 4, '0')
WHERE "serialNumber" IS NULL;

-- Enforce NOT NULL and unique index
ALTER TABLE "casting_applications" ALTER COLUMN "serialNumber" SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "casting_applications_serialNumber_key" ON "casting_applications"("serialNumber");
CREATE INDEX IF NOT EXISTS "casting_applications_serialNumber_idx" ON "casting_applications"("serialNumber");
