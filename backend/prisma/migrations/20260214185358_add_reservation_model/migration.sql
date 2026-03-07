-- CreateTable
CREATE TABLE "Reservation" (
    "id" TEXT NOT NULL,
    "guestName" TEXT NOT NULL,
    "roomNumber" TEXT NOT NULL,
    "phone" TEXT,
    "restaurant" TEXT NOT NULL DEFAULT 'main',
    "date" TEXT NOT NULL,
    "time" TEXT NOT NULL,
    "guestsCount" INTEGER NOT NULL DEFAULT 2,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "whatsappSent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reservation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Reservation_date_idx" ON "Reservation"("date");
