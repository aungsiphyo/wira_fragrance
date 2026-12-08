import "server-only";

import { randomBytes } from "node:crypto";
import { Bot, InlineKeyboard, type Context } from "grammy";
import { db } from "@/lib/server/db";
import { isAdminTelegramId } from "@/lib/server/admin";
import { getAdminNotificationChatIds, getEnv } from "@/lib/server/env";
import { PaymentError, MAX_RECEIPT_BYTES, submitReceipt } from "@/lib/server/payment";
import { processPendingNotifications } from "@/lib/server/notifications";

let bot: Bot | undefined;
let botInitPromise: Promise<void> | undefined;
const configuredBots = new WeakSet<Bot>();

export const telegramCommands = [
  { command: "start", description: "Wira Fragrance စတင်ရန်" },
  { command: "help", description: "အကူအညီရယူရန်" },
  { command: "myid", description: "မိမိ Telegram ID ကြည့်ရန်" },
  { command: "admin", description: "ဆိုင်စီမံရန်" },
];

function shopKeyboard(telegramUserId?: number) {
  const keyboard = new InlineKeyboard()
    .webApp("🛍️ ရေမွှေးဝယ်ယူရန်", getEnv().APP_URL)
    .row()
    .webApp("📦 ကျွန်ုပ်၏ အော်ဒါများ", `${getEnv().APP_URL}/orders`)
    .text("🧾 ငွေလွှဲ Screenshot ပို့ရန်", "receipt:start")
    .row()
    .text("💬 အကူအညီရယူရန်", "placeholder:help");
  if (telegramUserId !== undefined && isAdminTelegramId(telegramUserId)) {
    keyboard.row().webApp("ဆိုင်စီမံရန်", `${getEnv().APP_URL}/admin`);
  }
  return keyboard;
}

const welcomeText =
  "မင်္ဂလာပါ။ Wira Fragrance မှ ကြိုဆိုပါတယ်။\n\n" +
  "မိမိနှစ်သက်ရာ Authentic Branded Perfume များကို 10 ml မှစတင်၍ စိတ်ကြိုက်ရွေးချယ် ဝယ်ယူနိုင်ပါတယ်။";

async function createReceiptContext(telegramUserId: bigint, orderId: string) {
  const user = await db.user.findUnique({ where: { telegramUserId }, select: { id: true } });
  if (!user) return null;
  return db.receiptContext.create({ data: { token: randomBytes(12).toString("hex"), userId: user.id, orderId, expiresAt: new Date(Date.now() + 15 * 60_000) } });
}

async function promptReceipt(ctx: Context) {
  if (!ctx.from || !ctx.chat || ctx.chat.type !== "private") {
    await ctx.reply("ငွေလွှဲ Screenshot ကို private chat ထဲမှသာ ပို့ပေးပါ။");
    return;
  }
  const user = await db.user.findUnique({ where: { telegramUserId: BigInt(ctx.from.id) }, select: { id: true } });
  if (!user) {
    await ctx.reply("Shop ကို အရင်ဖွင့်ပြီး Telegram အကောင့်ကို ချိတ်ဆက်ပေးပါ။");
    return;
  }
  const orders = await db.order.findMany({
    where: { userId: user.id, status: { in: ["PENDING_PAYMENT", "PAYMENT_REJECTED", "PAYMENT_EXCEPTION", "EXPIRED", "CANCELLED"] } },
    select: { id: true, publicOrderCode: true, totalMmk: true, status: true },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  if (orders.length === 0) {
    await ctx.reply("ငွေလွှဲရန် အော်ဒါမတွေ့ပါ။ Shop ထဲမှ အော်ဒါတင်ပြီးနောက် Screenshot ပို့နိုင်ပါတယ်။", { reply_markup: shopKeyboard(ctx.from.id) });
    return;
  }
  if (orders.length === 1) {
    const context = await createReceiptContext(BigInt(ctx.from.id), orders[0].id);
    if (!context) return;
    await ctx.reply(`အော်ဒါ ${orders[0].publicOrderCode} (${orders[0].totalMmk.toLocaleString()} ကျပ်) အတွက် Screenshot ကို ဒီ chat ထဲ ပို့ပေးပါ။\n\nမည်သည့်အော်ဒါအတွက်လဲ မသေချာပါက Shop ထဲမှ မှန်ကန်သောအော်ဒါကို ရွေးပါ။`, { reply_markup: new InlineKeyboard().url("အော်ဒါစာမျက်နှာဖွင့်ရန်", `${getEnv().APP_URL}/payment/${orders[0].id}`) });
    return;
  }
  const keyboard = new InlineKeyboard();
  for (const order of orders) {
    const context = await createReceiptContext(BigInt(ctx.from.id), order.id);
    if (context) keyboard.text(`${order.publicOrderCode} · ${order.totalMmk.toLocaleString()} ကျပ်`, `receipt:select:${context.token}`).row();
  }
  await ctx.reply("Screenshot ပို့မည့် အော်ဒါကို အရင်ရွေးပေးပါ။ သက်တမ်းကုန်/ပယ်ဖျက်ထားသောအော်ဒါများကို ရွေးပါက စစ်ဆေးရန် exception အဖြစ်သွားပါမယ်။", { reply_markup: keyboard });
}

async function handleReceiptFile(ctx: Context, fileId: string, declaredMimeType: string, messageId: number, fileSize?: number) {
  if (!ctx.from || !ctx.chat || ctx.chat.type !== "private") return;
  if (fileSize && fileSize > MAX_RECEIPT_BYTES) {
    await ctx.reply("Screenshot ဖိုင်အရွယ်အစား 5 MB ထက် မကျော်ရပါ။");
    return;
  }
  const user = await db.user.findUnique({ where: { telegramUserId: BigInt(ctx.from.id) }, select: { id: true } });
  if (!user) { await ctx.reply("Shop ကို အရင်ဖွင့်ပြီး အကောင့်ချိတ်ဆက်ပေးပါ။"); return; }
  const context = await db.receiptContext.findFirst({ where: { userId: user.id, expiresAt: { gt: new Date() }, order: { status: { in: ["PENDING_PAYMENT", "PAYMENT_REJECTED", "PAYMENT_EXCEPTION", "EXPIRED", "CANCELLED"] } } }, orderBy: { createdAt: "desc" } });
  if (!context) { await ctx.reply("အော်ဒါရွေးချယ်မှု သက်တမ်းကုန်သွားပါပြီ။ ငွေလွှဲ Screenshot ပို့ရန် ခလုတ်ကို ပြန်နှိပ်ပါ။"); return; }
  try {
    const file = await ctx.api.getFile(fileId);
    if (!file.file_path) throw new Error("Telegram file path unavailable");
    const response = await fetch(`https://api.telegram.org/file/bot${getEnv().TELEGRAM_BOT_TOKEN}/${file.file_path}`, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error("Telegram file download failed");
    const bytes = new Uint8Array(await response.arrayBuffer());
    const result = await submitReceipt({ telegramUserId: BigInt(ctx.from.id), orderId: context.orderId, source: "TELEGRAM_BOT", submissionKey: `telegram:${messageId}`, bytes, declaredMimeType, telegramFileId: fileId, telegramMessageId: BigInt(messageId) });
    await processPendingNotifications();
    await ctx.reply(result.status === "PAYMENT_EXCEPTION" ? "Screenshot ကို လက်ခံရရှိပါပြီ။ ဤအော်ဒါသည် သက်တမ်းလွန်/ပယ်ဖျက်ပြီးဖြစ်သောကြောင့် ဆိုင်ဘက်မှ exception အဖြစ် စစ်ဆေးပေးပါမယ်။" : "Screenshot ကို လက်ခံရရှိပါပြီ။ ငွေပေးချေမှု စစ်ဆေးနေပါတယ်။ ထပ်မံငွေလွှဲရန် မလိုပါ။");
  } catch (error) {
    if (error instanceof PaymentError) await ctx.reply(error.message);
    else await ctx.reply("Screenshot ကို လက်ခံ၍ မရသေးပါ။ ခဏနေပြီး ပြန်ပို့ကြည့်ပါ။");
  }
}

export function configureBot(target: Bot): Bot {
  if (configuredBots.has(target)) return target;
  configuredBots.add(target);

  target.command("start", async (ctx) => { await ctx.reply(welcomeText, { reply_markup: shopKeyboard(ctx.from?.id) }); });
  target.command("help", async (ctx) => { await ctx.reply("ရေမွှေးရွေးချယ်ရန် Shop ကိုနှိပ်ပါ။ ကျွန်ုပ်၏ အော်ဒါများမှ ယခင်အော်ဒါများကို ပြန်ကြည့်နိုင်ပါတယ်။ ငွေလွှဲ Screenshot ကို အော်ဒါတစ်ခုရွေးပြီး ဒီ bot chat ထဲ ပို့နိုင်ပါတယ်။", { reply_markup: shopKeyboard(ctx.from?.id) }); });
  target.command("myid", async (ctx) => {
    if (ctx.chat.type !== "private" || !ctx.from) { await ctx.reply("ဤ command ကို private chat တွင်သာ အသုံးပြုနိုင်ပါတယ်။"); return; }
    await ctx.reply(`Telegram user ID: ${ctx.from.id}\nChat ID: ${ctx.chat.id}`);
  });
  target.command("admin", async (ctx) => {
    if (!ctx.from || !isAdminTelegramId(ctx.from.id)) { await ctx.reply("ခွင့်ပြုချက်မရှိပါ။"); return; }
    await ctx.reply("ဆိုင်စီမံရန် Admin Mini App ကို ဖွင့်ပါ။", { reply_markup: new InlineKeyboard().webApp("ဆိုင်စီမံရန်", `${getEnv().APP_URL}/admin`) });
  });
  target.command("admin_test", async (ctx) => {
    if (!ctx.from || !isAdminTelegramId(ctx.from.id)) { await ctx.reply("ခွင့်ပြုချက်မရှိပါ။"); return; }
    const adminChatIds = getAdminNotificationChatIds();
    if (adminChatIds.length === 0) { await ctx.reply("Admin notification configuration မပြည့်စုံသေးပါ။"); return; }
    const deliveries = await Promise.allSettled(adminChatIds.map((chatId) => ctx.api.sendMessage(chatId, "Wira Fragrance admin test notification အောင်မြင်ပါသည်။")));
    const failedCount = deliveries.filter((delivery) => delivery.status === "rejected").length;
    if (failedCount === deliveries.length) { await ctx.reply("Admin notification ပို့မရသေးပါ။"); return; }
    await ctx.reply(failedCount === 0 ? "Admin test notification အောင်မြင်ပါသည်။" : "Admin test notification ကို လက်ခံနိုင်သော Admin ဆီ ပို့ပြီးပါပြီ။");
  });

  target.callbackQuery("receipt:start", async (ctx) => { await ctx.answerCallbackQuery(); await promptReceipt(ctx); });
  target.callbackQuery(/^receipt:select:([a-f0-9]+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    if (!ctx.from) return;
    const context = await db.receiptContext.findUnique({ where: { token: ctx.match[1] }, include: { order: { select: { publicOrderCode: true, totalMmk: true, userId: true } } } });
    const user = await db.user.findUnique({ where: { telegramUserId: BigInt(ctx.from.id) }, select: { id: true } });
    if (!context || !user || context.userId !== user.id || context.expiresAt <= new Date()) { await ctx.reply("ဤရွေးချယ်မှု သက်တမ်းကုန်သွားပါပြီ။"); return; }
    await db.receiptContext.update({ where: { id: context.id }, data: { createdAt: new Date() } });
    await ctx.reply(`အော်ဒါ ${context.order.publicOrderCode} (${context.order.totalMmk.toLocaleString()} ကျပ်) ကို ရွေးထားပါတယ်။ Screenshot ကို ဒီ chat ထဲ ပို့ပေးပါ။`);
  });
  target.callbackQuery(/^admin:(approve|reject):(.+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    if (!ctx.from || !isAdminTelegramId(ctx.from.id)) { await ctx.reply("ခွင့်ပြုချက်မရှိပါ။"); return; }
    await ctx.reply("အတည်ပြု/ပယ်ဖျက်ရန် အတွက် Admin Mini App ကိုဖွင့်ပြီး အော်ဒါထဲမှ transaction reference နှင့် rejection reason ကို ဖြည့်ပေးပါ။", { reply_markup: new InlineKeyboard().webApp("Admin Mini App ဖွင့်ရန်", `${getEnv().APP_URL}/admin/orders/${ctx.match[2]}`) });
  });
  target.callbackQuery("placeholder:help", async (ctx) => { await ctx.answerCallbackQuery(); await ctx.reply("Shop ထဲမှ အော်ဒါတင်ပြီး ငွေလွှဲ Screenshot ကို အော်ဒါရွေးကာ ဒီ chat ထဲ ပို့နိုင်ပါတယ်။"); });
  target.on("message:photo", async (ctx) => { const photo = ctx.message.photo.at(-1); if (photo) await handleReceiptFile(ctx, photo.file_id, "image/jpeg", ctx.message.message_id, photo.file_size); });
  target.on("message:document", async (ctx) => { const document = ctx.message.document; if (["image/jpeg", "image/png", "image/webp"].includes(document.mime_type ?? "")) await handleReceiptFile(ctx, document.file_id, document.mime_type ?? "application/octet-stream", ctx.message.message_id, document.file_size); else await ctx.reply("JPEG, PNG သို့မဟုတ် WebP Screenshot သာ ပို့ပေးပါ။"); });
  return target;
}

export function getBot(): Bot { return configureBot(bot ??= new Bot(getEnv().TELEGRAM_BOT_TOKEN)); }

export async function ensureBotInitialized() {
  const target = getBot();
  if (!target.isInited()) {
    botInitPromise ??= target.init().catch((error) => { botInitPromise = undefined; throw error; });
    await botInitPromise;
  }
  return target;
}
