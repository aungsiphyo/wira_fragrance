import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin";
import { hasValidCartMutation } from "@/lib/server/cart-security";
import { retryNotification, processPendingNotifications } from "@/lib/server/notifications";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ notificationId: string }> }) { try { const session = await requireAdminSession(); if (!hasValidCartMutation(request, session.telegramUserId)) return NextResponse.json({ ok: false, error: "Invalid request origin" }, { status: 403 }); await retryNotification((await params).notificationId); await processPendingNotifications(); return NextResponse.json({ ok: true }); } catch { return NextResponse.json({ ok: false, error: "Notification retry failed" }, { status: 409 }); } }

