import { NextResponse } from "next/server";
import {
  AnalyticsRepository,
  normalizeStoreId,
  type OrderItemRecord,
  type OrderStatus,
} from "@/lib/repositories/analytics";
import { triggerSaleAlerts } from "@/lib/services/sale-alerts";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      storeId?: string;
      orderNumber?: string;
      totalAmount?: number;
      customerEmail?: string;
      customerName?: string;
      items?: OrderItemRecord[];
      sessionId?: string;
      status?: OrderStatus;
    };
    if (!body?.storeId || !body.orderNumber || !Number.isFinite(Number(body.totalAmount))) {
      return NextResponse.json({ error: "Invalid order payload" }, { status: 400 });
    }
    const order = await AnalyticsRepository.recordOrder({
      storeId: normalizeStoreId(body.storeId),
      orderNumber: String(body.orderNumber).slice(0, 80),
      totalAmount: Number(body.totalAmount),
      customerEmail: body.customerEmail || "customer@example.com",
      customerName: body.customerName,
      items: Array.isArray(body.items) ? body.items : [],
      sessionId: typeof body.sessionId === "string" ? body.sessionId : undefined,
      status: body.status === "PENDING" || body.status === "FAILED" ? body.status : "PAID",
    });
    const dispatch = order.status === "PAID" ? await triggerSaleAlerts(order) : null;
    return NextResponse.json({ ok: true, order, alert: dispatch?.alert ?? null, dispatch });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
