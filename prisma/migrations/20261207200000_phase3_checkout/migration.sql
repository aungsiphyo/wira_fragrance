ALTER TABLE "CheckoutDraft"
  ADD COLUMN "township" TEXT,
  ADD COLUMN "orderNotes" TEXT;

ALTER TABLE "Order"
  ADD COLUMN "township" TEXT,
  ADD COLUMN "orderNotes" TEXT,
  ADD COLUMN "checkoutRequestHash" TEXT NOT NULL DEFAULT '';

ALTER TABLE "Order"
  ALTER COLUMN "checkoutRequestHash" DROP DEFAULT;

ALTER TABLE "OrderItem"
  ADD COLUMN "volumeMlSnapshot" INTEGER NOT NULL DEFAULT 10,
  ADD COLUMN "imageReferenceSnapshot" TEXT;

ALTER TABLE "OrderItem"
  ALTER COLUMN "volumeMlSnapshot" DROP DEFAULT;

ALTER TABLE "ShopSettings"
  ADD COLUMN "supportedTownships" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "isDevelopment" BOOLEAN NOT NULL DEFAULT true;
