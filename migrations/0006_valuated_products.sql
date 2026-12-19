-- CreateTable
CREATE TABLE "valuated_product_data" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "valuated_product_data_productId_fkey" FOREIGN KEY ("productId") REFERENCES "financial_products" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "valuated_product_valuations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "valuatedProductDataId" TEXT NOT NULL,
    "value" REAL NOT NULL,
    "valueEur" REAL,
    "date" DATETIME NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "valuated_product_valuations_valuatedProductDataId_fkey" FOREIGN KEY ("valuatedProductDataId") REFERENCES "valuated_product_data" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "valuated_product_contributions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "valuatedProductDataId" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "amountEur" REAL,
    "date" DATETIME NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "valuated_product_contributions_valuatedProductDataId_fkey" FOREIGN KEY ("valuatedProductDataId") REFERENCES "valuated_product_data" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "valuated_product_data_productId_key" ON "valuated_product_data"("productId");

-- CreateIndex
CREATE INDEX "valuated_product_valuations_valuatedProductDataId_date_idx" ON "valuated_product_valuations"("valuatedProductDataId", "date");

-- CreateIndex
CREATE INDEX "valuated_product_contributions_valuatedProductDataId_date_idx" ON "valuated_product_contributions"("valuatedProductDataId", "date");
