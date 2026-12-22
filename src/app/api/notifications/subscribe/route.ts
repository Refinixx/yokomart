import { NextResponse } from "next/server";
import { normalizeStoreId } from "@/lib/repositories/analytics";
import { NotificationsRepository } from "@/lib/repositories/notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ ok: true, devices: await NotificationsRepository.count() });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      storeId?: string;
      subscription?: {
        endpoint?: string;
        keys?: { p256dh?: string; auth?: string };
        mode?: "webpush" | "local";
      };
    };
    const subscription = body?.subscription;
    if (!body?.storeId || !subscription?.endpoint) {
      return NextResponse.json({ error: "Invalid subscription payload" }, { status: 400 });
    }
    const record = await NotificationsRepository.subscribe({
      storeId: normalizeStoreId(body.storeId),
      endpoint: String(subscription.endpoint).slice(0, 600),
      p256dh: subscription.keys?.p256dh,
      auth: subscription.keys?.auth,
      mode: subscription.mode === "local" ? "local" : "webpush",
    });
    return NextResponse.json({ ok: true, id: record.id, devices: await NotificationsRepository.count() });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
