import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { ensureBotInitialized } from "@/lib/server/telegram";
import { getEnv } from "@/lib/server/env";
import { hasValidTelegramWebhookSecret } from "@/lib/server/webhook-security";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!hasValidTelegramWebhookSecret(request, getEnv().TELEGRAM_WEBHOOK_SECRET)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  let update: { update_id?: number };
  try { update = (await request.json()) as { update_id?: number }; } catch { return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 }); }
  if (!Number.isSafeInteger(update.update_id) || (update.update_id ?? 0) < 0) return NextResponse.json({ ok: false, error: "Invalid update" }, { status: 400 });

  const telegramId = BigInt(update.update_id as number);
  let shouldProcess = false;
  try {
    await db.webhookUpdate.create({ data: { telegramId, state: "PROCESSING" } });
    shouldProcess = true;
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const claimed = await db.webhookUpdate.updateMany({ where: { telegramId, state: { in: ["RECEIVED", "FAILED"] } }, data: { state: "PROCESSING", lastError: null } });
    shouldProcess = claimed.count === 1;
  }
  if (!shouldProcess) return NextResponse.json({ ok: true, duplicate: true });

  try {
    await (await ensureBotInitialized()).handleUpdate(update as never);
    await db.webhookUpdate.update({ where: { telegramId }, data: { state: "PROCESSED", processedAt: new Date(), lastError: null } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Telegram webhook processing failed", error instanceof Error ? error.message : "Unknown error");
    await db.webhookUpdate.update({ where: { telegramId }, data: { state: "FAILED", lastError: "Telegram update processing failed" } });
    return NextResponse.json({ ok: false, error: "Update processing failed" }, { status: 500 });
  }
}
