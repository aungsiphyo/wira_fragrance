-- DropIndex
DROP INDEX "ShopSettings_id_key";

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "fulfillmentNote" TEXT;

-- AlterTable
ALTER TABLE "ReceiptAttempt" ADD COLUMN     "mimeType" TEXT,
ADD COLUMN     "sha256" TEXT,
ADD COLUMN     "sizeBytes" INTEGER;

-- AlterTable
ALTER TABLE "ShopSettings" ADD COLUMN     "lowStockThreshold" INTEGER NOT NULL DEFAULT 2,
ADD COLUMN     "paymentEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "paymentInstructions" TEXT,
ADD COLUMN     "supportContact" TEXT;

-- CreateTable
CREATE TABLE "ReceiptContext" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReceiptContext_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ReceiptContext_token_key" ON "ReceiptContext"("token");

-- CreateIndex
CREATE INDEX "ReceiptContext_userId_expiresAt_idx" ON "ReceiptContext"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX "ReceiptContext_orderId_expiresAt_idx" ON "ReceiptContext"("orderId", "expiresAt");

-- AddForeignKey
ALTER TABLE "ReceiptContext" ADD CONSTRAINT "ReceiptContext_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReceiptContext" ADD CONSTRAINT "ReceiptContext_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
