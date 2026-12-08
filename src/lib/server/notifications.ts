import "server-only";

import { InputFile, InlineKeyboard } from "grammy";
import { db } from "@/lib/server/db";
import { getEnv } from "@/lib/server/env";
import { downloadPrivateObject } from "@/lib/server/storage";

const money = new Intl.NumberFormat("en-US");
export const MAX_NOTIFICATION_ATTEMPTS = 3;
export const DEFAULT_NOTIFICATION_BATCH_SIZE = 12;
const CLAIM_LEASE_MS = 5 * 60_000;
const RETRY_DELAYS_MS = [30_000, 5 * 60_000, 30 * 60_000] as const;

function amount(value: number) {
  return `${money.format(value)} ကျပ်`;
}

function customerMessage(eventKey: string, orderCode: string) {
  if (eventKey.startsWith("receipt-submitted:")) return `အော်ဒါ ${orderCode} အတွက် ငွေလွှဲအထောက်အထားကို လက်ခံရရှိပါပြီ။ ဆိုင်ဘက်မှ စစ်ဆေးပြီး ပြန်လည်အကြောင်းကြားပါမယ်။ ထပ်မံငွေလွှဲရန် မလိုပါ။`;
  if (eventKey.startsWith("payment-approved:")) return `အော်ဒါ ${orderCode} ၏ ငွေပေးချေမှုကို အတည်ပြုပြီးပါပြီ။ ဆိုင်ဘက်မှ အော်ဒါပြင်ဆင်ပေးပါမယ်။`;
  if (eventKey.startsWith("payment-rejected:")) return `အော်ဒါ ${orderCode} ၏ ငွေလွှဲအထောက်အထားကို ပြန်လည်စစ်ဆေးရန် လိုအပ်ပါသည်။ အော်ဒါစာမျက်နှာမှ အကြောင်းပြချက်ကို ကြည့်ပြီး ပြန်လည်တင်ပေးပါ။`;
  if (eventKey.startsWith("payment-exception:")) return `အော်ဒါ ${orderCode} ကို ဆိုင်ဘက်မှ ထပ်မံစစ်ဆေးရန် လိုအပ်နေပါသည်။ ခဏစောင့်ပြီး ဆိုင်ဘက်မှ ဆက်သွယ်လာသည်ကို စောင့်ပါ။`;
  if (eventKey.startsWith("fulfillment:")) return `အော်ဒါ ${orderCode} ၏ ပို့ဆောင်/လာယူမှု အခြေအနေ ပြောင်းလဲပါပြီ။ Shop ထဲရှိ အော်ဒါများတွင် ကြည့်နိုင်ပါတယ်။`;
  return `အော်ဒါ ${orderCode} နှင့် ပတ်သက်သည့် အခြေအနေအသစ် ရှိပါသည်။`;
}

async function sendJob(job: {
  id: string;
  eventKey: string;
  recipientKey: string;
  orderId: string | null;
}) {
  if (!job.orderId) throw new Error("Notification order is missing");
  const order = await db.order.findUnique({
    where: { id: job.orderId },
    include: {
      user: { select: { telegramUserId: true, firstName: true, lastName: true, username: true } },
      items: { orderBy: { id: "asc" } },
      payment: true,
      receiptAttempts: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!order) throw new Error("Notification order is missing");
  const { ensureBotInitialized } = await import("@/lib/server/telegram");
  const bot = await ensureBotInitialized();
  if (job.recipientKey.startsWith("telegram:")) {
    const telegramId = job.recipientKey.slice("telegram:".length);
    await bot.api.sendMessage(telegramId, customerMessage(job.eventKey, order.publicOrderCode));
    return;
  }
  if (!job.recipientKey.startsWith("admin:")) throw new Error("Notification recipient is invalid");
  const chatId = job.recipientKey.slice("admin:".length);
  const receiptId = job.eventKey.startsWith("receipt-review:") ? job.eventKey.slice("receipt-review:".length) : null;
  const receipt = receiptId ? order.receiptAttempts.find((candidate) => candidate.id === receiptId) : order.receiptAttempts[0];
  const customer = [order.user.firstName, order.user.lastName].filter(Boolean).join(" ");
  const items = order.items.map((item) => `• ${item.brandSnapshot} ${item.productNameSnapshot} × ${item.quantity}`).join("\n");
  const caption = [
    "Wira Fragrance — ငွေလွှဲစစ်ဆေးရန်",
    ...(order.isTestOrder ? ["⚠️ စမ်းသပ်မှုသာဖြစ်သည် — ငွေအစစ်မလွှဲပါနှင့်"] : []),
    `အော်ဒါ: ${order.publicOrderCode}`,
    `Customer: ${customer}${order.user.username ? ` (@${order.user.username})` : ""}`,
    `ဖုန်း: ${order.phone}`,
    items,
    `ပစ္စည်းဖိုး: ${amount(order.subtotalMmk)}`,
    `ပို့ဆောင်ခ: ${amount(order.deliveryFeeMmk)}`,
    `စုစုပေါင်း: ${amount(order.totalMmk)}`,
    `အခြေအနေ: ${order.status}`,
  ].join("\n");
  const keyboard = new InlineKeyboard()
    .text("✅ အတည်ပြုရန်", `admin:approve:${order.id}`)
    .text("❌ ပြန်ပယ်ရန်", `admin:reject:${order.id}`)
    .row()
    .url("အော်ဒါကြည့်ရန်", `${getEnv().APP_URL}/admin/orders/${order.id}`);
  if (receipt?.privateStorageKey) {
    const object = await downloadPrivateObject(receipt.privateStorageKey);
    await bot.api.sendPhoto(chatId, new InputFile(Buffer.from(object.bytes), `receipt-${order.publicOrderCode}.jpg`), { caption, reply_markup: keyboard });
  } else {
    await bot.api.sendMessage(chatId, caption, { reply_markup: keyboard });
  }
}

export type NotificationProcessResult = {
  reclaimed: number;
  claimed: number;
  sent: number;
  failed: number;
};

export function nextNotificationAttempt(attempt: number, now = new Date()) {
  const delay = RETRY_DELAYS_MS[Math.min(Math.max(attempt - 1, 0), RETRY_DELAYS_MS.length - 1)];
  return new Date(now.getTime() + delay);
}

export async function processPendingNotifications(limit = DEFAULT_NOTIFICATION_BATCH_SIZE): Promise<NotificationProcessResult> {
  const batchSize = Math.min(Math.max(Math.trunc(limit), 1), 50);
  const now = new Date();
  const reclaimed = await db.notification.updateMany({
    where: { state: "PROCESSING", claimedAt: { lt: new Date(now.getTime() - CLAIM_LEASE_MS) } },
    data: { state: "PENDING", claimedAt: null, nextAttemptAt: now, lastError: "Previous notification worker lease expired" },
  });
  const jobs = await db.notification.findMany({
    // Only due jobs are eligible. Manual retries reset nextAttemptAt to now.
    where: { state: { in: ["PENDING", "FAILED"] }, attempts: { lt: MAX_NOTIFICATION_ATTEMPTS }, nextAttemptAt: { lte: now } },
    orderBy: { createdAt: "asc" },
    take: batchSize,
  });
  const result: NotificationProcessResult = { reclaimed: reclaimed.count, claimed: 0, sent: 0, failed: 0 };
  for (const job of jobs) {
    const claimed = await db.notification.updateMany({
      where: { id: job.id, state: job.state, attempts: job.attempts, nextAttemptAt: job.nextAttemptAt },
      data: { attempts: { increment: 1 }, state: "PROCESSING", claimedAt: now, lastError: null },
    });
    if (claimed.count !== 1) continue;
    result.claimed += 1;
    const attempt = job.attempts + 1;
    try {
      await sendJob(job);
      const completed = await db.notification.updateMany({ where: { id: job.id, state: "PROCESSING", claimedAt: now }, data: { state: "SENT", sentAt: new Date(), claimedAt: null, lastError: null } });
      if (completed.count === 1) result.sent += 1;
    } catch {
      const failed = await db.notification.updateMany({
        where: { id: job.id, state: "PROCESSING", claimedAt: now },
        data: {
          state: attempt >= MAX_NOTIFICATION_ATTEMPTS ? "FAILED" : "PENDING",
          claimedAt: null,
          nextAttemptAt: nextNotificationAttempt(attempt),
          lastError: "Telegram notification delivery failed",
        },
      }).catch(() => ({ count: 0 }));
      if (failed.count === 1) result.failed += 1;
    }
  }
  return result;
}

export async function retryNotification(id: string) {
  return db.notification.update({ where: { id }, data: { state: "PENDING", attempts: 0, claimedAt: null, nextAttemptAt: new Date(), lastError: null } });
}
