import { z } from "zod";

const schema = z.object({
  TELEGRAM_BOT_TOKEN: z.string().min(1),
  TELEGRAM_WEBHOOK_SECRET: z.string().min(1),
  APP_URL: z.string().url(),
});

export function scriptEnv() {
  const result = schema.safeParse(process.env);
  if (!result.success) throw new Error("Missing Telegram script environment variables");
  return result.data;
}
