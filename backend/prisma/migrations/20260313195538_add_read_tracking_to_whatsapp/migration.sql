-- AlterTable
ALTER TABLE "WhatsappConversation" ADD COLUMN     "unreadCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "WhatsappMessage" ADD COLUMN     "isReadByStaff" BOOLEAN NOT NULL DEFAULT false;
