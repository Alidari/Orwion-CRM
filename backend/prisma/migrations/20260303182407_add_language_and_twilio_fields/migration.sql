/*
  Warnings:

  - You are about to drop the column `language` on the `WhatsappTemplate` table. All the data in the column will be lost.
  - Added the required column `languageId` to the `WhatsappTemplate` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "WhatsappTemplate" DROP CONSTRAINT "WhatsappTemplate_companyId_fkey";

-- AlterTable
ALTER TABLE "WhatsappTemplate" DROP COLUMN "language",
ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'UTILITY',
ADD COLUMN     "exampleValues" TEXT,
ADD COLUMN     "languageId" TEXT NOT NULL,
ALTER COLUMN "variables" DROP NOT NULL,
ALTER COLUMN "variables" DROP DEFAULT,
ALTER COLUMN "status" SET DEFAULT 'pending';

-- CreateTable
CREATE TABLE "Language" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Language_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Language_companyId_code_key" ON "Language"("companyId", "code");

-- AddForeignKey
ALTER TABLE "Language" ADD CONSTRAINT "Language_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WhatsappTemplate" ADD CONSTRAINT "WhatsappTemplate_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WhatsappTemplate" ADD CONSTRAINT "WhatsappTemplate_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "Language"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
