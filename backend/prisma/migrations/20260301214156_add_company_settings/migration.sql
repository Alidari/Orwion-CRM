-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "activeModules" TEXT NOT NULL DEFAULT '["assets", "tickets", "proposals", "crm", "inventory", "surveys", "service-forms", "menu", "bar-stock"]',
ADD COLUMN     "logoUrl" TEXT;
