CREATE TABLE IF NOT EXISTS "insurance_policies" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "planId" TEXT NOT NULL,
  "planName" TEXT NOT NULL,
  "yearlyPremium" INTEGER NOT NULL,
  "policyNumber" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "aadhaarLast4" TEXT NOT NULL,
  "team" TEXT,
  "artistRole" TEXT,
  "nomineeName" TEXT NOT NULL,
  "nomineeRelation" TEXT NOT NULL,
  "dpdpConsent" BOOLEAN NOT NULL DEFAULT true,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "validUntil" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "insurance_policies_policyNumber_key" ON "insurance_policies"("policyNumber");
CREATE INDEX IF NOT EXISTS "insurance_policies_userId_idx" ON "insurance_policies"("userId");
CREATE INDEX IF NOT EXISTS "insurance_policies_status_idx" ON "insurance_policies"("status");

CREATE TABLE IF NOT EXISTS "greeting_templates" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "key" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "greeting" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "greeting_templates_key_key" ON "greeting_templates"("key");
CREATE INDEX IF NOT EXISTS "greeting_templates_isActive_sortOrder_idx" ON "greeting_templates"("isActive", "sortOrder");

CREATE TABLE IF NOT EXISTS "legal_pages" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug" TEXT NOT NULL,
  "language" "Language" NOT NULL DEFAULT 'en',
  "title" TEXT NOT NULL,
  "bodyHtml" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "legal_pages_slug_language_key" ON "legal_pages"("slug", "language");
