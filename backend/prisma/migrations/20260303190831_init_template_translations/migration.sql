/*
  Warnings:

  - You are about to drop the column `content` on the `WhatsappTemplate` table. All the data in the column will be lost.
  - You are about to drop the column `languageId` on the `WhatsappTemplate` table. All the data in the column will be lost.
  - You are about to drop the column `rejectionReason` on the `WhatsappTemplate` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `WhatsappTemplate` table. All the data in the column will be lost.
  - You are about to drop the column `twilioTemplateId` on the `WhatsappTemplate` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "WhatsappTemplate" DROP CONSTRAINT "WhatsappTemplate_languageId_fkey";

-- DropIndex
DROP INDEX "WhatsappTemplate_twilioTemplateId_key";

-- AlterTable
ALTER TABLE "WhatsappTemplate" DROP COLUMN "content",
DROP COLUMN "languageId",
DROP COLUMN "rejectionReason",
DROP COLUMN "status",
DROP COLUMN "twilioTemplateId";

-- CreateTable
CREATE TABLE "WhatsappTemplateTranslation" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "languageId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "twilioTemplateId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WhatsappTemplateTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WhatsappTemplateTranslation_twilioTemplateId_key" ON "WhatsappTemplateTranslation"("twilioTemplateId");

-- CreateIndex
CREATE INDEX "WhatsappTemplateTranslation_templateId_idx" ON "WhatsappTemplateTranslation"("templateId");

-- CreateIndex
CREATE INDEX "WhatsappTemplateTranslation_languageId_idx" ON "WhatsappTemplateTranslation"("languageId");

-- CreateIndex
CREATE UNIQUE INDEX "WhatsappTemplateTranslation_templateId_languageId_key" ON "WhatsappTemplateTranslation"("templateId", "languageId");

-- AddForeignKey
ALTER TABLE "WhatsappTemplateTranslation" ADD CONSTRAINT "WhatsappTemplateTranslation_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "WhatsappTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WhatsappTemplateTranslation" ADD CONSTRAINT "WhatsappTemplateTranslation_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
