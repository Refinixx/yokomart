import { NextResponse } from "next/server";
import { AnalyticsRepository, normalizeStoreId, type EventType, type TrackPayload } from "@/lib/repositories/analytics";

export const dynamic = "force-dynamic";

const ALLOWED_EVENTS: EventType[] = ["HEARTBEAT", "PAGE_VIEW", "PRODUCT_VIEW", "ADD_TO_CART", "BEGIN_CHECKOUT"];

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<TrackPayload>;
    if (!body || typeof body !== "object" || !body.storeId || !body.sessionId || !body.eventType) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    if (!ALLOWED_EVENTS.includes(body.eventType as EventType)) {
      return NextResponse.json({ error: "Unsupported event type" }, { status: 400 });
    }
    const cartValue = Number(body.cartValue);
    const payload: TrackPayload = {
      storeId: normalizeStoreId(String(body.storeId)),
      sessionId: String(body.sessionId).slice(0, 128),
      eventType: body.eventType as EventType,
      path: typeof body.path === "string" ? body.path.slice(0, 300) : undefined,
      productId: typeof body.productId === "string" ? body.productId.slice(0, 80) : undefined,
      productName: typeof body.productName === "string" ? body.productName.slice(0, 160) : undefined,
      cartValue: Number.isFinite(cartValue) ? Math.max(0, cartValue) : undefined,
      referrer: typeof body.referrer === "string" ? body.referrer.slice(0, 300) : undefined,
    };
    await AnalyticsRepository.ingestEvent(payload);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
