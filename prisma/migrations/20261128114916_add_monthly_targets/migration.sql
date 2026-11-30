-- CreateTable
CREATE TABLE "MonthlyTarget" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "metricKey" TEXT NOT NULL,
    "target" REAL NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyTarget_month_year_metricKey_key" ON "MonthlyTarget"("month", "year", "metricKey");
