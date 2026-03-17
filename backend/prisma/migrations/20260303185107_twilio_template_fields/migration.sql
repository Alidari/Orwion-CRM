/*
  Warnings:

  - A unique constraint covering the columns `[twilioTemplateId]` on the table `WhatsappTemplate` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "WhatsappTemplate" ADD COLUMN     "rejectionReason" TEXT,
ADD COLUMN     "twilioTemplateId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "WhatsappTemplate_twilioTemplateId_key" ON "WhatsappTemplate"("twilioTemplateId");
