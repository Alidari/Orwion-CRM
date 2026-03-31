-- AlterTable: Add isInternal field to WhatsappMessage
ALTER TABLE "WhatsappMessage" ADD COLUMN IF NOT EXISTS "isInternal" BOOLEAN NOT NULL DEFAULT false;
