-- AlterTable: record which user ran a manual scan so scans can be scoped per user
ALTER TABLE "Scan" ADD COLUMN "userId" TEXT;

-- CreateIndex
CREATE INDEX "Scan_monitorId_createdAt_idx" ON "Scan"("monitorId", "createdAt");

-- CreateIndex
CREATE INDEX "Scan_userId_createdAt_idx" ON "Scan"("userId", "createdAt");
