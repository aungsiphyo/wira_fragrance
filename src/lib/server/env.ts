import "server-only";
import { z } from "zod";

const adminIdsSchema = z.string().default("").refine(
  (value) => value === "" || value.split(",").every((id) => /^\d+$/.test(id.trim()) && BigInt(id.trim()) > BigInt(0)),
  "ADMIN_TELEGRAM_IDS must be a comma-separated list of positive Telegram IDs",
);
const adminChatIdSchema = z.string().default("").refine(
  (value) => value === "" || /^-?\d+$/.test(value.trim()),
  "ADMIN_CHAT_ID must be a Telegram chat ID",
);
const adminChatIdsSchema = z.string().default("").refine(
  (value) => value === "" || value.split(",").every((id) => /^-?\d+$/.test(id.trim())),
  "ADMIN_CHAT_IDS must be a comma-separated list of Telegram chat IDs",
);

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1).optional(),
  TELEGRAM_BOT_TOKEN: z.string().min(1),
  TELEGRAM_BOT_USERNAME: z.string().min(1),
  TELEGRAM_WEBHOOK_SECRET: z.string().min(1),
  ADMIN_TELEGRAM_IDS: adminIdsSchema,
  ADMIN_CHAT_ID: adminChatIdSchema,
  ADMIN_CHAT_IDS: adminChatIdsSchema,
  SESSION_SECRET: z.string().min(32),
  APP_URL: z.string().url(),
  TELEGRAM_AUTH_MAX_AGE_SECONDS: z.coerce.number().int().positive().default(86400),
});

let cachedEnv: z.infer<typeof envSchema> | undefined;

export function getEnv() {
  if (cachedEnv) return cachedEnv;
  const result = parseServerEnv(process.env);
  if (!result.success) {
    throw new Error(`Invalid server environment: ${result.error.issues.map((issue) => issue.path.join(".")).join(", ")}`);
  }
  cachedEnv = result.data;
  return cachedEnv;
}

export function parseServerEnv(input: Record<string, string | undefined>) {
  return envSchema.safeParse(input);
}

export function assertProductionReadyEnv() {
  const env = getEnv();
  if (env.ADMIN_TELEGRAM_IDS.length === 0 || env.ADMIN_CHAT_ID.length === 0) {
    throw new Error("Production admin configuration is required");
  }
  return env;
}

export function getAdminTelegramIds() {
  return getEnv().ADMIN_TELEGRAM_IDS.split(",").map((id) => id.trim()).filter(Boolean);
}

export function getAdminNotificationChatIdsFromValues(adminChatId: string, adminTelegramIds: string, adminChatIds = "") {
  if (!adminChatId.trim() && !adminChatIds.trim()) return [];
  return [...new Set([
    ...(adminChatId.trim() ? [adminChatId.trim()] : []),
    ...adminChatIds.split(",").map((id) => id.trim()).filter(Boolean),
    ...adminTelegramIds.split(",").map((id) => id.trim()).filter(Boolean),
  ])];
}

export function getAdminNotificationChatIds() {
  const env = getEnv();
  return getAdminNotificationChatIdsFromValues(env.ADMIN_CHAT_ID, env.ADMIN_TELEGRAM_IDS, env.ADMIN_CHAT_IDS);
}
