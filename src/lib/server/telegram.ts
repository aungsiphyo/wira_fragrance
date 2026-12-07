import "server-only";
import { Bot } from "grammy";
import { getEnv } from "@/lib/server/env";

let bot: Bot | undefined;

export function getBot() {
  return (bot ??= new Bot(getEnv().TELEGRAM_BOT_TOKEN));
}
