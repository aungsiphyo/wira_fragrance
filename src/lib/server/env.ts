import "server-only";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1).optional(),
  TELEGRAM_BOT_TOKEN: z.string().min(1),
  TELEGRAM_BOT_USERNAME: z.string().min(1),
  TELEGRAM_WEBHOOK_SECRET: z.string().min(1),
  ADMIN_TELEGRAM_IDS: z.string().min(1),
  ADMIN_CHAT_ID: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  APP_URL: z.string().url(),
});

let cachedEnv: z.infer<typeof envSchema> | undefined;

export function getEnv() {
  if (cachedEnv) return cachedEnv;
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(`Invalid server environment: ${result.error.issues.map((issue) => issue.path.join(".")).join(", ")}`);
  }
  cachedEnv = result.data;
  return cachedEnv;
}

export function getAdminTelegramIds() {
  return getEnv().ADMIN_TELEGRAM_IDS.split(",").map((id) => id.trim()).filter(Boolean);
}
