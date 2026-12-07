ALTER TABLE "ShopSettings"
  ADD CONSTRAINT "ShopSettings_phase4_values_check"
  CHECK ("lowStockThreshold" >= 0 AND ("paymentEnabled" = false OR ("paymentEnabled" = true AND "merchantName" IS NOT NULL AND "merchantPhone" IS NOT NULL AND "merchantQrReference" IS NOT NULL)));
