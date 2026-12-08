import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

if (process.env.NODE_ENV === "production" || process.env.DEPLOYMENT_ENV === "production") throw new Error("Refusing to configure development payment in production");
if (process.env.WIRA_DEV_CONFIG_CONFIRM !== "1") throw new Error("This script requires WIRA_DEV_CONFIG_CONFIRM=1");

const [qrPath, merchantName, merchantPhone] = process.argv.slice(2);
if (!qrPath || !merchantName || !merchantPhone) throw new Error("Usage: configure-development-payment.mjs <qr-path> <merchant-name> <merchant-phone>");

const prisma = new PrismaClient();
const files = new Files({ adapter: neon({ bucket: "uploads" }) });
try {
  const bytes = new Uint8Array(await readFile(qrPath));
  const key = `payment/qr/development/${randomBytes(16).toString("hex")}.jpg`;
  await files.upload(key, bytes, { contentType: "image/jpeg", cacheControl: "no-store" });
  await prisma.shopSettings.upsert({
    where: { id: "default" },
    update: { merchantName, merchantPhone, merchantQrReference: key, paymentEnabled: false, paymentSimulationEnabled: true, paymentInstructions: "စမ်းသပ်မှုသာဖြစ်သည် — ငွေအစစ်မလွှဲပါနှင့်။ Test receipt ကိုသာ တင်ပေးပါ။", isDevelopment: true },
    create: { id: "default", merchantName, merchantPhone, merchantQrReference: key, paymentEnabled: false, paymentSimulationEnabled: true, paymentInstructions: "စမ်းသပ်မှုသာဖြစ်သည် — ငွေအစစ်မလွှဲပါနှင့်။ Test receipt ကိုသာ တင်ပေးပါ။", deliveryEnabled: true, pickupEnabled: true, supportedTownships: ["ရန်ကုန် (စမ်းသပ်မှု)"], deliveryFeeMmk: 3000, reservationMinutes: 30, isDevelopment: true },
  });
} finally {
  await prisma.$disconnect();
}
