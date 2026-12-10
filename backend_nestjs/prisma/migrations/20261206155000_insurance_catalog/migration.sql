CREATE TABLE "insurance_plans" (
  "id" TEXT PRIMARY KEY,
  "nameEnglish" TEXT NOT NULL,
  "nameOdia" TEXT NOT NULL,
  "yearlyPremium" INTEGER NOT NULL,
  "coverAmount" INTEGER NOT NULL,
  "description" TEXT NOT NULL,
  "isPopular" BOOLEAN NOT NULL DEFAULT FALSE,
  "isPublished" BOOLEAN NOT NULL DEFAULT TRUE,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "insurance_plans" ("id", "nameEnglish", "nameOdia", "yearlyPremium", "coverAmount", "description", "isPopular", "sortOrder")
VALUES
  ('silver', 'Silver', 'ସିଲଭର', 365, 300000, 'Stage cover', false, 1),
  ('gold', 'Gold', 'ଗୋଲ୍ଡ', 750, 600000, 'Family and medical cover', true, 2),
  ('platinum', 'Platinum', 'ପ୍ଲାଟିନମ', 1200, 1000000, 'Full protection', false, 3);

ALTER TABLE "insurance_policies" ADD COLUMN "coverAmount" INTEGER;
