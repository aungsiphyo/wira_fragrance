import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { setSessionCookie } from "@/lib/server/session";
import { validateTelegramInitData } from "@/lib/server/telegram-auth";
import { z } from "zod";

const bodySchema = z.object({ initData: z.string().min(1).max(4096) });

export async function POST(request: Request) {
  try {
    const body = bodySchema.parse(await request.json());
    const { user } = validateTelegramInitData(body.initData);
    const dbUser = await db.user.upsert({
      where: { telegramUserId: BigInt(user.id) },
      update: { firstName: user.first_name, lastName: user.last_name ?? null, username: user.username ?? null },
      create: { telegramUserId: BigInt(user.id), firstName: user.first_name, lastName: user.last_name, username: user.username },
    });
    await setSessionCookie(dbUser.telegramUserId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Telegram authentication failed" }, { status: 401 });
  }
}
