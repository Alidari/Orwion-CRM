-- CreateTable
CREATE TABLE "Bar" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Bar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BarStock" (
    "id" TEXT NOT NULL,
    "barId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "euroRate" DOUBLE PRECISION NOT NULL DEFAULT 35.5,
    "items" TEXT NOT NULL DEFAULT '[]',
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BarStock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BarStock_barId_idx" ON "BarStock"("barId");

-- CreateIndex
CREATE UNIQUE INDEX "BarStock_barId_date_key" ON "BarStock"("barId", "date");

-- AddForeignKey
ALTER TABLE "BarStock" ADD CONSTRAINT "BarStock_barId_fkey" FOREIGN KEY ("barId") REFERENCES "Bar"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
