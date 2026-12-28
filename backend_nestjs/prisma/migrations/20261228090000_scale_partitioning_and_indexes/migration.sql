-- Versioned High-Scale Indexing & Table Partitioning Migration (#25, #31)
-- Designed for 1,000,000+ users: composite B-tree + BRIN indexes on append-heavy
-- tables and declarative monthly range partitioning for high-volume event streams.

-- 1. High-concurrency composite & BRIN indexes for million-user query paths
CREATE INDEX IF NOT EXISTS "notifications_userId_isRead_createdAt_idx"
  ON "notifications" ("userId", "isRead", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "points_ledger_userId_reason_createdAt_idx"
  ON "points_ledger" ("userId", "reason", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "audit_logs_createdAt_brin_idx"
  ON "audit_logs" USING BRIN ("createdAt");

CREATE INDEX IF NOT EXISTS "points_ledger_createdAt_brin_idx"
  ON "points_ledger" USING BRIN ("createdAt");

CREATE INDEX IF NOT EXISTS "articles_kind_status_publishedAt_idx"
  ON "articles" ("kind", "status", "publishedAt" DESC)
  WHERE "deletedAt" IS NULL;

-- 2. Declarative Monthly Range-Partitioned High-Volume Activity Stream (#25)
CREATE TABLE IF NOT EXISTS "activity_events_partitioned" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID,
  "eventType" TEXT NOT NULL,
  "entityId" TEXT,
  "meta" JSONB,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY ("id", "createdAt")
) PARTITION BY RANGE ("createdAt");

CREATE INDEX IF NOT EXISTS "activity_events_part_user_created_idx"
  ON "activity_events_partitioned" ("userId", "createdAt" DESC);

CREATE TABLE IF NOT EXISTS "activity_events_2026_q4"
  PARTITION OF "activity_events_partitioned"
  FOR VALUES FROM ('2026-10-01 00:00:00+00') TO ('2027-01-01 00:00:00+00');

CREATE TABLE IF NOT EXISTS "activity_events_2027_q1"
  PARTITION OF "activity_events_partitioned"
  FOR VALUES FROM ('2027-01-01 00:00:00+00') TO ('2027-04-01 00:00:00+00');

CREATE TABLE IF NOT EXISTS "activity_events_2027_q2"
  PARTITION OF "activity_events_partitioned"
  FOR VALUES FROM ('2027-04-01 00:00:00+00') TO ('2027-07-01 00:00:00+00');

CREATE TABLE IF NOT EXISTS "activity_events_default"
  PARTITION OF "activity_events_partitioned" DEFAULT;
