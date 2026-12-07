-- CreateTable and enum statements are generated from prisma/schema.prisma.
-- This migration is intentionally reviewed and includes invariants that Prisma
-- schema syntax cannot express portably.

CREATE TYPE "OrderStatus" AS ENUM ('PENDING_PAYMENT', 'PAYMENT_REVIEW', 'PAYMENT_REJECTED', 'PAYMENT_EXCEPTION', 'CONFIRMED', 'PREPARING', 'SHIPPED', 'READY_FOR_PICKUP', 'COMPLETED', 'EXPIRED', 'CANCELLED');
CREATE TYPE "FulfillmentMethod" AS ENUM ('DELIVERY', 'PICKUP');
CREATE TYPE "ReservationState" AS ENUM ('ACTIVE', 'CONSUMED', 'RELEASED');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'REVIEW', 'REJECTED', 'VERIFIED', 'EXCEPTION');
CREATE TYPE "ReceiptSource" AS ENUM ('MINI_APP', 'TELEGRAM_BOT');
CREATE TYPE "InventoryReason" AS ENUM ('INITIAL_SEED', 'RESTOCK', 'MANUAL_ADJUSTMENT', 'ORDER_CONFIRMED', 'ORDER_CORRECTION');
CREATE TYPE "NotificationState" AS ENUM ('PENDING', 'SENT', 'FAILED');
CREATE TYPE "WebhookState" AS ENUM ('RECEIVED', 'PROCESSING', 'PROCESSED', 'FAILED');

CREATE TABLE "User" ("id" TEXT NOT NULL, "telegramUserId" BIGINT NOT NULL, "firstName" TEXT NOT NULL, "lastName" TEXT, "username" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "User_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Product" ("id" TEXT NOT NULL, "slug" TEXT NOT NULL, "brand" TEXT NOT NULL, "name" TEXT NOT NULL, "concentration" TEXT NOT NULL, "description" TEXT NOT NULL, "scentProfile" TEXT NOT NULL, "topNotes" TEXT[], "middleNotes" TEXT[], "baseNotes" TEXT[], "suitableFor" TEXT NOT NULL, "occasions" TEXT NOT NULL, "imageReference" TEXT, "priceMmk" INTEGER NOT NULL, "onHand" INTEGER NOT NULL DEFAULT 0, "reserved" INTEGER NOT NULL DEFAULT 0, "active" BOOLEAN NOT NULL DEFAULT false, "isSample" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Product_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Cart" ("id" TEXT NOT NULL, "userId" TEXT NOT NULL, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Cart_pkey" PRIMARY KEY ("id"));
CREATE TABLE "CartItem" ("id" TEXT NOT NULL, "cartId" TEXT NOT NULL, "productId" TEXT NOT NULL, "quantity" INTEGER NOT NULL, CONSTRAINT "CartItem_pkey" PRIMARY KEY ("id"));
CREATE TABLE "CheckoutDraft" ("id" TEXT NOT NULL, "userId" TEXT NOT NULL, "customerName" TEXT, "phone" TEXT, "fulfillmentMethod" "FulfillmentMethod", "address" TEXT, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "CheckoutDraft_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Order" ("id" TEXT NOT NULL, "publicOrderCode" TEXT NOT NULL, "userId" TEXT NOT NULL, "status" "OrderStatus" NOT NULL DEFAULT 'PENDING_PAYMENT', "checkoutIdempotencyKey" TEXT NOT NULL, "customerName" TEXT NOT NULL, "phone" TEXT NOT NULL, "fulfillmentMethod" "FulfillmentMethod" NOT NULL, "address" TEXT, "subtotalMmk" INTEGER NOT NULL, "deliveryFeeMmk" INTEGER NOT NULL, "totalMmk" INTEGER NOT NULL, "merchantNameSnapshot" TEXT, "merchantPhoneSnapshot" TEXT, "merchantQrReference" TEXT, "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Order_pkey" PRIMARY KEY ("id"));
CREATE TABLE "OrderItem" ("id" TEXT NOT NULL, "orderId" TEXT NOT NULL, "productId" TEXT NOT NULL, "productNameSnapshot" TEXT NOT NULL, "brandSnapshot" TEXT NOT NULL, "concentrationSnapshot" TEXT NOT NULL, "unitPriceMmk" INTEGER NOT NULL, "quantity" INTEGER NOT NULL, CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Reservation" ("id" TEXT NOT NULL, "orderId" TEXT NOT NULL, "productId" TEXT NOT NULL, "quantity" INTEGER NOT NULL, "state" "ReservationState" NOT NULL DEFAULT 'ACTIVE', "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Reservation_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Payment" ("id" TEXT NOT NULL, "orderId" TEXT NOT NULL, "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING', "verifiedTransactionRef" TEXT, "verifiedAmountMmk" INTEGER, "verifiedByTelegramId" BIGINT, "rejectionReason" TEXT, "reviewedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Payment_pkey" PRIMARY KEY ("id"));
CREATE TABLE "ReceiptAttempt" ("id" TEXT NOT NULL, "orderId" TEXT NOT NULL, "source" "ReceiptSource" NOT NULL, "telegramFileId" TEXT, "telegramMessageId" BIGINT, "privateStorageKey" TEXT, "submissionKey" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "ReceiptAttempt_pkey" PRIMARY KEY ("id"));
CREATE TABLE "InventoryMovement" ("id" TEXT NOT NULL, "productId" TEXT NOT NULL, "orderId" TEXT, "delta" INTEGER NOT NULL, "reason" "InventoryReason" NOT NULL, "actor" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "InventoryMovement_pkey" PRIMARY KEY ("id"));
CREATE TABLE "ShopSettings" ("id" TEXT NOT NULL, "merchantName" TEXT, "merchantPhone" TEXT, "merchantQrReference" TEXT, "deliveryEnabled" BOOLEAN NOT NULL DEFAULT false, "pickupEnabled" BOOLEAN NOT NULL DEFAULT false, "deliveryFeeMmk" INTEGER, "reservationMinutes" INTEGER NOT NULL DEFAULT 30, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "ShopSettings_pkey" PRIMARY KEY ("id"));
CREATE TABLE "AuditEvent" ("id" TEXT NOT NULL, "actor" TEXT NOT NULL, "userId" TEXT, "action" TEXT NOT NULL, "entityId" TEXT NOT NULL, "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Notification" ("id" TEXT NOT NULL, "orderId" TEXT, "eventKey" TEXT NOT NULL, "recipientKey" TEXT NOT NULL, "state" "NotificationState" NOT NULL DEFAULT 'PENDING', "attempts" INTEGER NOT NULL DEFAULT 0, "lastError" TEXT, "sentAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Notification_pkey" PRIMARY KEY ("id"));
CREATE TABLE "WebhookUpdate" ("id" TEXT NOT NULL, "telegramId" BIGINT NOT NULL, "state" "WebhookState" NOT NULL DEFAULT 'RECEIVED', "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "processedAt" TIMESTAMP(3), "lastError" TEXT, CONSTRAINT "WebhookUpdate_pkey" PRIMARY KEY ("id"));

CREATE UNIQUE INDEX "User_telegramUserId_key" ON "User"("telegramUserId");
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");
CREATE UNIQUE INDEX "Cart_userId_key" ON "Cart"("userId");
CREATE UNIQUE INDEX "CartItem_cartId_productId_key" ON "CartItem"("cartId", "productId");
CREATE UNIQUE INDEX "CheckoutDraft_userId_key" ON "CheckoutDraft"("userId");
CREATE UNIQUE INDEX "Order_publicOrderCode_key" ON "Order"("publicOrderCode");
CREATE UNIQUE INDEX "Order_userId_checkoutIdempotencyKey_key" ON "Order"("userId", "checkoutIdempotencyKey");
CREATE UNIQUE INDEX "Reservation_orderId_productId_key" ON "Reservation"("orderId", "productId");
CREATE UNIQUE INDEX "Payment_orderId_key" ON "Payment"("orderId");
CREATE UNIQUE INDEX "Payment_verifiedTransactionRef_key" ON "Payment"("verifiedTransactionRef");
CREATE UNIQUE INDEX "ReceiptAttempt_orderId_submissionKey_key" ON "ReceiptAttempt"("orderId", "submissionKey");
CREATE UNIQUE INDEX "ShopSettings_id_key" ON "ShopSettings"("id");
CREATE UNIQUE INDEX "Notification_eventKey_recipientKey_key" ON "Notification"("eventKey", "recipientKey");
CREATE UNIQUE INDEX "WebhookUpdate_telegramId_key" ON "WebhookUpdate"("telegramId");
CREATE INDEX "Product_active_brand_name_idx" ON "Product"("active", "brand", "name");
CREATE INDEX "CartItem_productId_idx" ON "CartItem"("productId");
CREATE INDEX "Order_userId_createdAt_idx" ON "Order"("userId", "createdAt");
CREATE INDEX "Order_status_expiresAt_idx" ON "Order"("status", "expiresAt");
CREATE INDEX "OrderItem_productId_idx" ON "OrderItem"("productId");
CREATE INDEX "Reservation_productId_state_expiresAt_idx" ON "Reservation"("productId", "state", "expiresAt");
CREATE INDEX "ReceiptAttempt_orderId_createdAt_idx" ON "ReceiptAttempt"("orderId", "createdAt");
CREATE INDEX "InventoryMovement_productId_createdAt_idx" ON "InventoryMovement"("productId", "createdAt");
CREATE INDEX "InventoryMovement_orderId_idx" ON "InventoryMovement"("orderId");
CREATE INDEX "AuditEvent_entityId_createdAt_idx" ON "AuditEvent"("entityId", "createdAt");
CREATE INDEX "AuditEvent_userId_createdAt_idx" ON "AuditEvent"("userId", "createdAt");
CREATE INDEX "Notification_state_updatedAt_idx" ON "Notification"("state", "updatedAt");
CREATE INDEX "WebhookUpdate_state_receivedAt_idx" ON "WebhookUpdate"("state", "receivedAt");

CREATE UNIQUE INDEX "Order_one_active_per_user_idx" ON "Order"("userId") WHERE "status" IN ('PENDING_PAYMENT', 'PAYMENT_REVIEW', 'PAYMENT_REJECTED', 'PAYMENT_EXCEPTION');
ALTER TABLE "Product" ADD CONSTRAINT "Product_stock_check" CHECK ("onHand" >= 0 AND "reserved" >= 0 AND "reserved" <= "onHand" AND "priceMmk" >= 0);
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_quantity_check" CHECK ("quantity" > 0);
ALTER TABLE "Order" ADD CONSTRAINT "Order_money_check" CHECK ("subtotalMmk" >= 0 AND "deliveryFeeMmk" >= 0 AND "totalMmk" = "subtotalMmk" + "deliveryFeeMmk");
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_values_check" CHECK ("quantity" > 0 AND "unitPriceMmk" >= 0);
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_quantity_check" CHECK ("quantity" > 0);
ALTER TABLE "ShopSettings" ADD CONSTRAINT "ShopSettings_values_check" CHECK ("reservationMinutes" > 0 AND ("deliveryFeeMmk" IS NULL OR "deliveryFeeMmk" >= 0));

ALTER TABLE "Cart" ADD CONSTRAINT "Cart_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "Cart"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CheckoutDraft" ADD CONSTRAINT "CheckoutDraft_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReceiptAttempt" ADD CONSTRAINT "ReceiptAttempt_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
