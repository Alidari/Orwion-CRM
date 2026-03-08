-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "demoExpiresAt" TIMESTAMP(3),
ADD COLUMN     "isDemo" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "Company_isDemo_idx" ON "Company"("isDemo");
