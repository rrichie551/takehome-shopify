-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" DATETIME,
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "accountOwner" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT,
    "collaborator" BOOLEAN DEFAULT false,
    "emailVerified" BOOLEAN DEFAULT false,
    "refreshToken" TEXT,
    "refreshTokenExpires" DATETIME
);

-- CreateTable
CREATE TABLE "Shop" (
    "shop" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL DEFAULT '',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "installedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "previewEndsAt" DATETIME NOT NULL,
    "plan" TEXT NOT NULL DEFAULT 'free',
    "planCheckedAt" DATETIME,
    "lastSyncAt" DATETIME,
    "syncedFromDay" TEXT,
    "syncCursor" TEXT,
    "syncStatus" TEXT NOT NULL DEFAULT 'new',
    "shippingMode" TEXT NOT NULL DEFAULT 'charged',
    "shippingValue" REAL NOT NULL DEFAULT 0,
    "feePercent" REAL NOT NULL DEFAULT 2.9,
    "feeFixed" REAL NOT NULL DEFAULT 0.3,
    "previewNoticeSeen" BOOLEAN NOT NULL DEFAULT false,
    "costsReviewedAt" DATETIME
);

-- CreateTable
CREATE TABLE "VariantCost" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productTitle" TEXT NOT NULL,
    "variantTitle" TEXT NOT NULL,
    "sku" TEXT NOT NULL DEFAULT '',
    "price" REAL NOT NULL DEFAULT 0,
    "imageUrl" TEXT,
    "shopifyCost" REAL,
    "customCost" REAL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "OrderFact" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "processedAt" DATETIME NOT NULL,
    "day" TEXT NOT NULL,
    "netSales" REAL NOT NULL,
    "shippingRevenue" REAL NOT NULL,
    "discounts" REAL NOT NULL,
    "refunds" REAL NOT NULL,
    "tax" REAL NOT NULL,
    "actualFees" REAL,
    "channel" TEXT NOT NULL,
    "cancelled" BOOLEAN NOT NULL DEFAULT false,
    "linesJson" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "AdSpend" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "shop" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'manual'
);

-- CreateTable
CREATE TABLE "FixedCost" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "shop" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "monthly" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "VariantCost_shop_idx" ON "VariantCost"("shop");

-- CreateIndex
CREATE INDEX "VariantCost_shop_sku_idx" ON "VariantCost"("shop", "sku");

-- CreateIndex
CREATE INDEX "OrderFact_shop_day_idx" ON "OrderFact"("shop", "day");

-- CreateIndex
CREATE INDEX "AdSpend_shop_day_idx" ON "AdSpend"("shop", "day");

-- CreateIndex
CREATE UNIQUE INDEX "AdSpend_shop_day_channel_key" ON "AdSpend"("shop", "day", "channel");

-- CreateIndex
CREATE INDEX "FixedCost_shop_idx" ON "FixedCost"("shop");
