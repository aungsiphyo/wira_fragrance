import "server-only";
import { Bot, InlineKeyboard } from "grammy";
import { getEnv } from "@/lib/server/env";
import { isAdminTelegramId } from "@/lib/server/admin";

let bot: Bot | undefined;
let botInitPromise: Promise<void> | undefined;
const configuredBots = new WeakSet<Bot>();

export const telegramCommands = [
  { command: "start", description: "Wira Fragrance စတင်ရန်" },
  { command: "help", description: "အကူအညီရယူရန်" },
  { command: "myid", description: "မိမိ Telegram ID ကြည့်ရန်" },
];

function shopKeyboard() {
  return new InlineKeyboard()
    .webApp("🛍️ ရေမွှေးဝယ်ယူရန်", getEnv().APP_URL)
    .row()
    .webApp("📦 ကျွန်ုပ်၏ အော်ဒါများ", `${getEnv().APP_URL}/orders`)
    .text("🧾 ငွေလွှဲ Screenshot ပို့ရန်", "placeholder:receipt")
    .row()
    .text("💬 အကူအညီရယူရန်", "placeholder:help");
}

const welcomeText =
  "မင်္ဂလာပါ။ Wira Fragrance မှ ကြိုဆိုပါတယ်။\n\n" +
  "မိမိနှစ်သက်ရာ Authentic Branded Perfume များကို 10 ml မှစတင်၍ စိတ်ကြိုက်ရွေးချယ် ဝယ်ယူနိုင်ပါတယ်။";

export function configureBot(target: Bot): Bot {
  if (configuredBots.has(target)) return target;
  configuredBots.add(target);

  target.command("start", async (ctx) => {
    await ctx.reply(welcomeText, { reply_markup: shopKeyboard() });
  });

  target.command("help", async (ctx) => {
    await ctx.reply("ရေမွှေးရွေးချယ်ရန် Shop ကိုနှိပ်ပါ။ ကျွန်ုပ်၏ အော်ဒါများမှ ယခင်အော်ဒါများကို ပြန်ကြည့်နိုင်ပါတယ်။ ငွေလွှဲ Screenshot လုပ်ဆောင်ချက်ကို Phase 4 တွင် ထည့်သွင်းပါမည်။", {
      reply_markup: shopKeyboard(),
    });
  });

  target.command("myid", async (ctx) => {
    if (ctx.chat.type !== "private" || !ctx.from) {
      await ctx.reply("ဤ command ကို private chat တွင်သာ အသုံးပြုနိုင်ပါတယ်။");
      return;
    }
    await ctx.reply(`Telegram user ID: ${ctx.from.id}\nChat ID: ${ctx.chat.id}`);
  });

  target.command("admin_test", async (ctx) => {
    if (!ctx.from || !isAdminTelegramId(ctx.from.id)) {
      await ctx.reply("ခွင့်ပြုချက်မရှိပါ။");
      return;
    }
    if (!getEnv().ADMIN_CHAT_ID) {
      await ctx.reply("Admin notification configuration မပြည့်စုံသေးပါ။");
      return;
    }
    await ctx.api.sendMessage(getEnv().ADMIN_CHAT_ID, "Wira Fragrance admin test notification အောင်မြင်ပါသည်။");
    await ctx.reply("Admin test notification အောင်မြင်ပါသည်။");
  });

  target.callbackQuery(/^placeholder:(receipt|help)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.reply("ဤလုပ်ဆောင်ချက်ကို Phase 4 တွင် ထည့်သွင်းပေးပါမည်။ အော်ဒါများကို Shop ထဲရှိ ကျွန်ုပ်၏ အော်ဒါများမှ ကြည့်နိုင်ပါတယ်။");
  });

  return target;
}

export function getBot(): Bot {
  return configureBot(bot ??= new Bot(getEnv().TELEGRAM_BOT_TOKEN));
}

export async function ensureBotInitialized() {
  const target = getBot();
  if (!target.isInited()) {
    botInitPromise ??= target.init().catch((error) => {
      botInitPromise = undefined;
      throw error;
    });
    await botInitPromise;
  }
  return target;
}
