CREATE TABLE "notification_reads" (
  "notificationId" UUID NOT NULL REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("notificationId", "userId")
);
CREATE INDEX "notification_reads_userId_idx" ON "notification_reads"("userId");
