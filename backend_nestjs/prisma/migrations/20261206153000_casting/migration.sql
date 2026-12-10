CREATE TYPE "CastingType" AS ENUM ('audition', 'casting');
CREATE TYPE "CastingApplicationStatus" AS ENUM ('submitted', 'reviewing', 'accepted', 'declined');
CREATE TABLE "casting_opportunities" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "location" TEXT NOT NULL,
  "eligibility" TEXT NOT NULL,
  "type" "CastingType" NOT NULL,
  "imageUrl" TEXT,
  "deadline" TIMESTAMP(3) NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'draft',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "casting_opportunities_status_deadline_idx" ON "casting_opportunities"("status", "deadline");
CREATE TABLE "casting_applications" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "opportunityId" UUID NOT NULL REFERENCES "casting_opportunities"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "statement" TEXT NOT NULL,
  "status" "CastingApplicationStatus" NOT NULL DEFAULT 'submitted',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "casting_applications_opportunityId_userId_key" ON "casting_applications"("opportunityId", "userId");
CREATE INDEX "casting_applications_userId_createdAt_idx" ON "casting_applications"("userId", "createdAt");
CREATE INDEX "casting_applications_status_createdAt_idx" ON "casting_applications"("status", "createdAt");
CREATE TABLE "saved_opportunities" (
  "opportunityId" UUID NOT NULL REFERENCES "casting_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("opportunityId", "userId")
);
CREATE INDEX "saved_opportunities_userId_idx" ON "saved_opportunities"("userId");
