BEGIN;

-- These objects may already exist on databases initialized with db push.
ALTER TABLE "greeting_templates" ADD COLUMN IF NOT EXISTS "imageUrl" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "gender" TEXT;

CREATE TABLE IF NOT EXISTS "subscription_plans" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "priceInr" INTEGER NOT NULL,
    "durationDays" INTEGER NOT NULL DEFAULT 30,
    "features" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "user_subscriptions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "planId" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "amountInr" INTEGER NOT NULL,
    "paymentRef" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "user_subscriptions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "finance_transactions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID,
    "type" TEXT NOT NULL,
    "amountInr" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'completed',
    "reference" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "finance_transactions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "subscription_plans_code_key" ON "subscription_plans"("code");
CREATE INDEX IF NOT EXISTS "subscription_plans_isActive_sortOrder_idx" ON "subscription_plans"("isActive", "sortOrder");
CREATE INDEX IF NOT EXISTS "user_subscriptions_userId_status_idx" ON "user_subscriptions"("userId", "status");
CREATE INDEX IF NOT EXISTS "user_subscriptions_planId_idx" ON "user_subscriptions"("planId");
CREATE INDEX IF NOT EXISTS "finance_transactions_type_createdAt_idx" ON "finance_transactions"("type", "createdAt");
CREATE INDEX IF NOT EXISTS "insurance_policies_planId_idx" ON "insurance_policies"("planId");
CREATE INDEX IF NOT EXISTS "insurance_policies_createdAt_idx" ON "insurance_policies"("createdAt");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'user_subscriptions'::regclass AND conname = 'user_subscriptions_userId_fkey'
    ) THEN
        ALTER TABLE "user_subscriptions" ADD CONSTRAINT "user_subscriptions_userId_fkey"
            FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'user_subscriptions'::regclass AND conname = 'user_subscriptions_planId_fkey'
    ) THEN
        ALTER TABLE "user_subscriptions" ADD CONSTRAINT "user_subscriptions_planId_fkey"
            FOREIGN KEY ("planId") REFERENCES "subscription_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'finance_transactions'::regclass AND conname = 'finance_transactions_userId_fkey'
    ) THEN
        ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_userId_fkey"
            FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

COMMIT;
