ALTER TABLE "quizzes"
  ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "isPublished" BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE "quiz_attempts" ADD COLUMN "pointsAwarded" INTEGER;

UPDATE "quiz_attempts" AS a
SET "pointsAwarded" = CASE WHEN a."isCorrect" THEN q.points ELSE 0 END
FROM "quizzes" AS q
WHERE q.id = a."quizId";
