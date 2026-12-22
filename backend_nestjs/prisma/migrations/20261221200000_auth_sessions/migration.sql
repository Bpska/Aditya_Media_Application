BEGIN;

CREATE TABLE "auth_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "otpVerifiedAt" TIMESTAMP(3),
    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "auth_sessions_userId_fkey" FOREIGN KEY ("userId")
        REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "auth_sessions_userId_revokedAt_idx" ON "auth_sessions"("userId", "revokedAt");

ALTER TABLE "refresh_tokens" ADD COLUMN "sessionId" UUID;
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_sessionId_fkey"
    FOREIGN KEY ("sessionId") REFERENCES "auth_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "refresh_tokens_sessionId_idx" ON "refresh_tokens"("sessionId");

ALTER TABLE "otp_requests" ADD COLUMN "staffUserId" UUID;
ALTER TABLE "otp_requests" ADD CONSTRAINT "otp_requests_staffUserId_fkey"
    FOREIGN KEY ("staffUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "otp_requests_staffUserId_idx" ON "otp_requests"("staffUserId");

COMMIT;
