-- ============================================================
-- SYNC: Schema changes applied via db push (no migration file)
-- Covers all drift detected between migrations and actual DB
-- ============================================================

-- 1. User tablosuna allowedModules kolonu ekle
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "allowedModules" TEXT;

-- 2. Department tablosu (eğer yoksa oluştur)
CREATE TABLE IF NOT EXISTS "Department" (
    "id"        TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name"      TEXT NOT NULL,
    "slug"      TEXT NOT NULL,
    "icon"      TEXT NOT NULL DEFAULT 'Building',
    "color"     TEXT NOT NULL DEFAULT 'bg-blue-500',
    "isActive"  BOOLEAN NOT NULL DEFAULT true,
    "order"     INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Department_companyId_slug_key" ON "Department"("companyId", "slug");
CREATE INDEX IF NOT EXISTS "Department_companyId_idx" ON "Department"("companyId");

ALTER TABLE "Department" DROP CONSTRAINT IF EXISTS "Department_companyId_fkey";
ALTER TABLE "Department" ADD CONSTRAINT "Department_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

-- 3. GuestReservation tablosu (eğer yoksa oluştur)
CREATE TABLE IF NOT EXISTS "GuestReservation" (
    "id"           TEXT NOT NULL,
    "guestId"      TEXT NOT NULL,
    "roomNumber"   TEXT NOT NULL,
    "checkInDate"  TIMESTAMP(3) NOT NULL,
    "checkOutDate" TIMESTAMP(3),
    "notes"        TEXT,
    "welcomeSent"  BOOLEAN NOT NULL DEFAULT false,
    "status"       TEXT NOT NULL DEFAULT 'active',
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"    TIMESTAMP(3) NOT NULL,
    "companyId"    TEXT NOT NULL,
    CONSTRAINT "GuestReservation_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "GuestReservation_guestId_idx" ON "GuestReservation"("guestId");
CREATE INDEX IF NOT EXISTS "GuestReservation_companyId_idx" ON "GuestReservation"("companyId");
CREATE INDEX IF NOT EXISTS "GuestReservation_roomNumber_idx" ON "GuestReservation"("roomNumber");

ALTER TABLE "GuestReservation" DROP CONSTRAINT IF EXISTS "GuestReservation_companyId_fkey";
ALTER TABLE "GuestReservation" ADD CONSTRAINT "GuestReservation_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "GuestReservation" DROP CONSTRAINT IF EXISTS "GuestReservation_guestId_fkey";
ALTER TABLE "GuestReservation" ADD CONSTRAINT "GuestReservation_guestId_fkey"
    FOREIGN KEY ("guestId") REFERENCES "Guest"(id) ON DELETE CASCADE;

-- 4. Guest tablosundan eski alanları kaldır, yeni alan ekle
ALTER TABLE "Guest" DROP COLUMN IF EXISTS "checkInDate";
ALTER TABLE "Guest" DROP COLUMN IF EXISTS "checkOutDate";
ALTER TABLE "Guest" DROP COLUMN IF EXISTS "notes";
ALTER TABLE "Guest" DROP COLUMN IF EXISTS "roomNumber";
ALTER TABLE "Guest" DROP COLUMN IF EXISTS "welcomeSent";
ALTER TABLE "Guest" ADD COLUMN IF NOT EXISTS "language" TEXT NOT NULL DEFAULT 'tr';

CREATE INDEX IF NOT EXISTS "Guest_phone_idx" ON "Guest"("phone");

-- 5. GuestRequest: trackingToken kolonu ekle
ALTER TABLE "GuestRequest" ADD COLUMN IF NOT EXISTS "trackingToken" TEXT;
UPDATE "GuestRequest" SET "trackingToken" = gen_random_uuid()::text WHERE "trackingToken" IS NULL;
ALTER TABLE "GuestRequest" ALTER COLUMN "trackingToken" SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "GuestRequest_trackingToken_key" ON "GuestRequest"("trackingToken");

-- 6. Bar tablosuna yeni kolonlar ekle
ALTER TABLE "Bar" ADD COLUMN IF NOT EXISTS "icon"     TEXT NOT NULL DEFAULT 'Wine';
ALTER TABLE "Bar" ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Bar" ADD COLUMN IF NOT EXISTS "order"    INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Bar" ADD COLUMN IF NOT EXISTS "slug"     TEXT NOT NULL DEFAULT '';

CREATE UNIQUE INDEX IF NOT EXISTS "Bar_companyId_slug_key" ON "Bar"("companyId", "slug");

-- 7. WhatsappConversation: aiEnabled ve unreadCount kolonları
ALTER TABLE "WhatsappConversation" ADD COLUMN IF NOT EXISTS "aiEnabled"    BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "WhatsappConversation" ADD COLUMN IF NOT EXISTS "unreadCount"  INTEGER NOT NULL DEFAULT 0;

-- 8. WhatsappWorkflow tablosu (eğer yoksa oluştur)
CREATE TABLE IF NOT EXISTS "WhatsappWorkflow" (
    "id"           TEXT NOT NULL,
    "companyId"    TEXT,
    "name"         TEXT NOT NULL,
    "description"  TEXT,
    "triggerEvent" TEXT NOT NULL,
    "isActive"     BOOLEAN NOT NULL DEFAULT true,
    "isDefault"    BOOLEAN NOT NULL DEFAULT false,
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"    TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WhatsappWorkflow_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "WhatsappWorkflow_companyId_idx" ON "WhatsappWorkflow"("companyId");
CREATE INDEX IF NOT EXISTS "WhatsappWorkflow_triggerEvent_idx" ON "WhatsappWorkflow"("triggerEvent");

ALTER TABLE "WhatsappWorkflow" DROP CONSTRAINT IF EXISTS "WhatsappWorkflow_companyId_fkey";
ALTER TABLE "WhatsappWorkflow" ADD CONSTRAINT "WhatsappWorkflow_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

-- 9. WhatsappWorkflowStep tablosu (eğer yoksa oluştur)
CREATE TABLE IF NOT EXISTS "WhatsappWorkflowStep" (
    "id"         TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "stepOrder"  INTEGER NOT NULL,
    "type"       TEXT NOT NULL,
    "config"     TEXT NOT NULL,
    CONSTRAINT "WhatsappWorkflowStep_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "WhatsappWorkflowStep_workflowId_idx" ON "WhatsappWorkflowStep"("workflowId");

ALTER TABLE "WhatsappWorkflowStep" DROP CONSTRAINT IF EXISTS "WhatsappWorkflowStep_workflowId_fkey";
ALTER TABLE "WhatsappWorkflowStep" ADD CONSTRAINT "WhatsappWorkflowStep_workflowId_fkey"
    FOREIGN KEY ("workflowId") REFERENCES "WhatsappWorkflow"(id) ON DELETE CASCADE;

-- 10. Cascade delete: tüm Company ilişkileri
ALTER TABLE "Asset"          DROP CONSTRAINT IF EXISTS "Asset_companyId_fkey";
ALTER TABLE "Asset"          ADD CONSTRAINT "Asset_companyId_fkey"          FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "Ticket"         DROP CONSTRAINT IF EXISTS "Ticket_companyId_fkey";
ALTER TABLE "Ticket"         ADD CONSTRAINT "Ticket_companyId_fkey"         FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "ServiceForm"    DROP CONSTRAINT IF EXISTS "ServiceForm_companyId_fkey";
ALTER TABLE "ServiceForm"    ADD CONSTRAINT "ServiceForm_companyId_fkey"    FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "Proposal"       DROP CONSTRAINT IF EXISTS "Proposal_companyId_fkey";
ALTER TABLE "Proposal"       ADD CONSTRAINT "Proposal_companyId_fkey"       FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "GuestRequest"   DROP CONSTRAINT IF EXISTS "GuestRequest_companyId_fkey";
ALTER TABLE "GuestRequest"   ADD CONSTRAINT "GuestRequest_companyId_fkey"   FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "InventoryItem"  DROP CONSTRAINT IF EXISTS "InventoryItem_companyId_fkey";
ALTER TABLE "InventoryItem"  ADD CONSTRAINT "InventoryItem_companyId_fkey"  FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "Bar"            DROP CONSTRAINT IF EXISTS "Bar_companyId_fkey";
ALTER TABLE "Bar"            ADD CONSTRAINT "Bar_companyId_fkey"            FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "Reservation"    DROP CONSTRAINT IF EXISTS "Reservation_companyId_fkey";
ALTER TABLE "Reservation"    ADD CONSTRAINT "Reservation_companyId_fkey"    FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "Review"         DROP CONSTRAINT IF EXISTS "Review_companyId_fkey";
ALTER TABLE "Review"         ADD CONSTRAINT "Review_companyId_fkey"         FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "MenuItem"       DROP CONSTRAINT IF EXISTS "MenuItem_companyId_fkey";
ALTER TABLE "MenuItem"       ADD CONSTRAINT "MenuItem_companyId_fkey"       FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "Guest"          DROP CONSTRAINT IF EXISTS "Guest_companyId_fkey";
ALTER TABLE "Guest"          ADD CONSTRAINT "Guest_companyId_fkey"          FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "Survey"         DROP CONSTRAINT IF EXISTS "Survey_companyId_fkey";
ALTER TABLE "Survey"         ADD CONSTRAINT "Survey_companyId_fkey"         FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "WhatsappRule"   DROP CONSTRAINT IF EXISTS "WhatsappRule_companyId_fkey";
ALTER TABLE "WhatsappRule"   ADD CONSTRAINT "WhatsappRule_companyId_fkey"   FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

ALTER TABLE "AuditLog"       DROP CONSTRAINT IF EXISTS "AuditLog_companyId_fkey";
ALTER TABLE "AuditLog"       ADD CONSTRAINT "AuditLog_companyId_fkey"       FOREIGN KEY ("companyId") REFERENCES "Company"(id) ON DELETE CASCADE;

-- 11. Cascade delete: Bar → BarStock
ALTER TABLE "BarStock" DROP CONSTRAINT IF EXISTS "BarStock_barId_fkey";
ALTER TABLE "BarStock" ADD CONSTRAINT "BarStock_barId_fkey"
    FOREIGN KEY ("barId") REFERENCES "Bar"(id) ON DELETE CASCADE;

-- 12. Cascade delete: SurveyResponse ilişkileri
ALTER TABLE "SurveyResponse" DROP CONSTRAINT IF EXISTS "SurveyResponse_surveyId_fkey";
ALTER TABLE "SurveyResponse" ADD CONSTRAINT "SurveyResponse_surveyId_fkey"
    FOREIGN KEY ("surveyId") REFERENCES "Survey"(id) ON DELETE CASCADE;

ALTER TABLE "SurveyResponse" DROP CONSTRAINT IF EXISTS "SurveyResponse_questionId_fkey";
ALTER TABLE "SurveyResponse" ADD CONSTRAINT "SurveyResponse_questionId_fkey"
    FOREIGN KEY ("questionId") REFERENCES "SurveyQuestion"(id) ON DELETE CASCADE;

ALTER TABLE "SurveyResponse" DROP CONSTRAINT IF EXISTS "SurveyResponse_guestId_fkey";
ALTER TABLE "SurveyResponse" ADD CONSTRAINT "SurveyResponse_guestId_fkey"
    FOREIGN KEY ("guestId") REFERENCES "Guest"(id) ON DELETE CASCADE;

-- 13. Cascade delete: WhatsappRule → WhatsappTemplate
ALTER TABLE "WhatsappRule" DROP CONSTRAINT IF EXISTS "WhatsappRule_templateId_fkey";
ALTER TABLE "WhatsappRule" ADD CONSTRAINT "WhatsappRule_templateId_fkey"
    FOREIGN KEY ("templateId") REFERENCES "WhatsappTemplate"(id) ON DELETE CASCADE;

-- 14. Cascade delete: WhatsappTemplateTranslation → Language
ALTER TABLE "WhatsappTemplateTranslation" DROP CONSTRAINT IF EXISTS "WhatsappTemplateTranslation_languageId_fkey";
ALTER TABLE "WhatsappTemplateTranslation" ADD CONSTRAINT "WhatsappTemplateTranslation_languageId_fkey"
    FOREIGN KEY ("languageId") REFERENCES "Language"(id) ON DELETE CASCADE;

-- 15. Cascade delete: Ticket ilişkileri
ALTER TABLE "Ticket" DROP CONSTRAINT IF EXISTS "Ticket_assetId_fkey";
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_assetId_fkey"
    FOREIGN KEY ("assetId") REFERENCES "Asset"(id) ON DELETE SET NULL;

ALTER TABLE "Ticket" DROP CONSTRAINT IF EXISTS "Ticket_assignedToId_fkey";
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_assignedToId_fkey"
    FOREIGN KEY ("assignedToId") REFERENCES "User"(id) ON DELETE SET NULL;

ALTER TABLE "Ticket" DROP CONSTRAINT IF EXISTS "Ticket_createdById_fkey";
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "User"(id) ON DELETE CASCADE;

-- 16. Cascade delete: ServiceForm → Ticket
ALTER TABLE "ServiceForm" DROP CONSTRAINT IF EXISTS "ServiceForm_ticketId_fkey";
ALTER TABLE "ServiceForm" ADD CONSTRAINT "ServiceForm_ticketId_fkey"
    FOREIGN KEY ("ticketId") REFERENCES "Ticket"(id) ON DELETE CASCADE;

ALTER TABLE "ServiceForm" DROP CONSTRAINT IF EXISTS "ServiceForm_technicianId_fkey";
ALTER TABLE "ServiceForm" ADD CONSTRAINT "ServiceForm_technicianId_fkey"
    FOREIGN KEY ("technicianId") REFERENCES "User"(id) ON DELETE CASCADE;

-- 17. Cascade delete: Proposal → User
ALTER TABLE "Proposal" DROP CONSTRAINT IF EXISTS "Proposal_createdById_fkey";
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "User"(id) ON DELETE CASCADE;

-- 18. Cascade delete: GuestRequest → User (SET NULL)
ALTER TABLE "GuestRequest" DROP CONSTRAINT IF EXISTS "GuestRequest_assignedToId_fkey";
ALTER TABLE "GuestRequest" ADD CONSTRAINT "GuestRequest_assignedToId_fkey"
    FOREIGN KEY ("assignedToId") REFERENCES "User"(id) ON DELETE SET NULL;

-- 19. Cascade delete: Notification → User
ALTER TABLE "Notification" DROP CONSTRAINT IF EXISTS "Notification_userId_fkey";
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE;
