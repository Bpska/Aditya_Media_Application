BEGIN;

CREATE TABLE IF NOT EXISTS "quiz_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "quiz_categories_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "quiz_categories_name_key" ON "quiz_categories"("name");
CREATE INDEX IF NOT EXISTS "quiz_categories_isActive_sortOrder_idx" ON "quiz_categories"("isActive", "sortOrder");

ALTER TABLE "quizzes" ADD COLUMN IF NOT EXISTS "categoryId" UUID;
ALTER TABLE "quizzes" ADD COLUMN IF NOT EXISTS "scheduledAt" TIMESTAMP(3);
ALTER TABLE "quizzes" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'quizzes'::regclass AND conname = 'quizzes_categoryId_fkey'
    ) THEN
        ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_categoryId_fkey"
            FOREIGN KEY ("categoryId") REFERENCES "quiz_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS "quizzes_categoryId_idx" ON "quizzes"("categoryId");
CREATE INDEX IF NOT EXISTS "quizzes_deletedAt_idx" ON "quizzes"("deletedAt");
CREATE INDEX IF NOT EXISTS "quizzes_scheduledAt_idx" ON "quizzes"("scheduledAt");

-- Seed default starter categories idempotently so category-first workflow works out of the box
INSERT INTO "quiz_categories" ("name", "description", "sortOrder", "updatedAt")
VALUES
  ('Odisha Culture & Jatra', 'Heritage, festivals, temples, and Jatra stage trivia', 1, CURRENT_TIMESTAMP),
  ('General Knowledge', 'Daily current affairs, geography, and civic awareness', 2, CURRENT_TIMESTAMP),
  ('Health & Wellness', 'Ama Sarira daily wellness, nutrition, and hygiene facts', 3, CURRENT_TIMESTAMP),
  ('Entertainment & Sports', 'Cinema, music, cricket, and popular trivia', 4, CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO NOTHING;

-- Attach any existing uncategorized quizzes to the default first category
UPDATE "quizzes"
SET "categoryId" = (SELECT "id" FROM "quiz_categories" ORDER BY "sortOrder" ASC LIMIT 1)
WHERE "categoryId" IS NULL;

COMMIT;
