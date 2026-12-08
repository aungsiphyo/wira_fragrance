ALTER TABLE "Order" ADD COLUMN "isTestOrder" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Payment" ADD COLUMN "isTestPayment" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "ShopSettings" ADD COLUMN "paymentSimulationEnabled" BOOLEAN NOT NULL DEFAULT false;

UPDATE "ShopSettings"
SET "paymentSimulationEnabled" = true
WHERE "isDevelopment" = true AND "paymentEnabled" = false;

ALTER TABLE "ShopSettings"
ADD CONSTRAINT "ShopSettings_payment_mode_check"
CHECK (
  ("paymentSimulationEnabled" = false OR "isDevelopment" = true)
  AND NOT ("paymentEnabled" = true AND "paymentSimulationEnabled" = true)
);
