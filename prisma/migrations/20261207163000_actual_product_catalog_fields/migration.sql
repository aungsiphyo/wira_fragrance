ALTER TABLE "Product"
  ADD COLUMN "displayBrand" TEXT,
  ADD COLUMN "volumeMl" INTEGER NOT NULL DEFAULT 10,
  ADD COLUMN "marketedGender" TEXT,
  ADD COLUMN "shortDescription" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "recommendedWeather" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "identityStatus" TEXT,
  ADD COLUMN "researchSource" TEXT;

ALTER TABLE "Product"
  ADD CONSTRAINT "Product_volumeMl_check" CHECK ("volumeMl" > 0);
