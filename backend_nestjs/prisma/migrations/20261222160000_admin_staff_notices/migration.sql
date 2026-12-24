CREATE TABLE "staff_notices" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "recipientId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),
    CONSTRAINT "staff_notices_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "staff_notices_recipientId_fkey" FOREIGN KEY ("recipientId")
        REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "staff_notices_recipientId_readAt_createdAt_idx"
    ON "staff_notices"("recipientId", "readAt", "createdAt");
