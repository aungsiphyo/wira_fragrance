import { z } from "zod";

const positiveIdList = (value) => value.length > 0 && value.split(",").every((id) => /^\d+$/.test(id.trim()) && BigInt(id.trim()) > 0n);
const chatIdList = (value) => value.length > 0 && value.split(",").every((id) => /^-?\d+$/.test(id.trim()));
const schema = z.object({
  DATABASE_URL: z.string().min(1),
  DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
  DIRECT_URL: z.string().min(1).optional(),
  TELEGRAM_BOT_TOKEN: z.string().min(1),
  TELEGRAM_BOT_USERNAME: z.string().min(1),
  TELEGRAM_WEBHOOK_SECRET: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  APP_URL: z.string().url().refine((value) => new URL(value).protocol === "https:", "APP_URL must use HTTPS"),
  DEPLOYMENT_ENV: z.literal("production"),
  SCHEDULER_SECRET: z.string().min(32),
  ADMIN_TELEGRAM_IDS: z.string().refine(positiveIdList, "ADMIN_TELEGRAM_IDS is required"),
  ADMIN_CHAT_ID: z.string().default(""),
  ADMIN_CHAT_IDS: z.string().default(""),
}).superRefine((value, context) => {
  if (!value.DIRECT_URL && !value.DATABASE_URL_UNPOOLED) context.addIssue({ code: "custom", path: ["DIRECT_URL"], message: "A direct migration URL is required" });
  if (!value.ADMIN_CHAT_ID && !value.ADMIN_CHAT_IDS) context.addIssue({ code: "custom", path: ["ADMIN_CHAT_ID"], message: "At least one admin notification chat is required" });
  if (value.ADMIN_CHAT_ID && !chatIdList(value.ADMIN_CHAT_ID)) context.addIssue({ code: "custom", path: ["ADMIN_CHAT_ID"], message: "ADMIN_CHAT_ID is invalid" });
  if (value.ADMIN_CHAT_IDS && !chatIdList(value.ADMIN_CHAT_IDS)) context.addIssue({ code: "custom", path: ["ADMIN_CHAT_IDS"], message: "ADMIN_CHAT_IDS is invalid" });
});

const result = schema.safeParse(process.env);
if (!result.success) {
  console.error(`Production environment validation failed: ${result.error.issues.map((issue) => issue.path.join(".")).join(", ")}`);
  process.exitCode = 1;
} else {
  console.log("Production environment validation passed");
}
