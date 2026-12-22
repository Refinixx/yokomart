import { NextResponse } from "next/server";
import { AnalyticsRepository, normalizeStoreId, type OrderItemRecord, type OrderStatus } from "@/lib/repositories/analytics";
import { triggerSaleAlerts } from "@/lib/services/sale-alerts";
import { sendEmailSilently } from "@/lib/services/email";

export const dynamic = "force-dynamic";

/**
 * Sample payment webhook (Stripe / Paystack / Flutterwave handover).
 * In production verify the provider signature before trusting `payload`, then record the paid order,
 * send the customer receipt and fan out merchant sale alerts. The demo accepts the normalized JSON shape below.
 */
export async function POST(req: Request) {
  try {
    // TODO [DB CONNECT]: verify signature (Stripe `constructEvent`, Paystack HMAC-SHA512) before processing.
    const payload = (await req.json()) as {
      type?: string;
      status?: OrderStatus;
      storeId?: string;
      orderNumber?: string;
      totalAmount?: number;
      customerEmail?: string;
      customerName?: string;
      items?: OrderItemRecord[];
      sessionId?: string;
    };

    const type = (payload.type || "").toLowerCase();
    const ignoredType =
      payload.type &&
      !["payment_intent.succeeded", "charge.succeeded", "charge.success", "order_paid", "payment_failed", "payment.pending", "order_failed"].includes(type);
    if (ignoredType) return NextResponse.json({ received: true, ignored: true });
    if (!payload.storeId || !payload.orderNumber || !Number.isFinite(Number(payload.totalAmount))) {
      return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
    }

    const failed = payload.status === "FAILED" || type.includes("fail");
    const pending = payload.status === "PENDING" || type.includes("pending");
    const status: OrderStatus = failed ? "FAILED" : pending ? "PENDING" : "PAID";
    const order = await AnalyticsRepository.recordOrder({
      storeId: normalizeStoreId(payload.storeId),
      orderNumber: payload.orderNumber,
      totalAmount: Number(payload.totalAmount),
      customerEmail: payload.customerEmail || "customer@example.com",
      customerName: payload.customerName,
      items: Array.isArray(payload.items) ? payload.items : [],
      sessionId: payload.sessionId,
      status,
    });

    const origin = process.env.NEXT_PUBLIC_APP_URL || "https://yokamart.com";
    const firstName = (order.customerName || "there").split(/\s+/)[0];
    const items = order.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      meta: `Qty ${item.quantity}`,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    }));
    const baseVars = {
      appUrl: origin,
      firstName,
      customerName: order.customerName,
      email: order.customerEmail,
      orderNumber: order.orderNumber,
      orderTotal: order.totalAmount,
      subtotal: order.totalAmount,
      discount: 0,
      tax: 0,
      shipping: 0,
      total: order.totalAmount,
      items,
      paymentMethod: pending ? "Bank transfer" : "Card ending 4242",
      paymentReference: `YOKA-${order.orderNumber}-REF`,
      paymentReason: "Your bank declined the card authorization. No charge was made.",
      transactionId: `TXN-${order.orderNumber}`,
      orderUrl: `${origin}/orders`,
      trackUrl: `${origin}/orders?tracking=${encodeURIComponent(order.orderNumber)}`,
    };

    let alert = null;
    let dispatch = null;
    if (order.status === "PAID") {
      dispatch = await triggerSaleAlerts(order);
      alert = dispatch.alert;
      await sendEmailSilently({ templateId: "order_confirmation", to: order.customerEmail, toName: order.customerName, storeId: order.storeId, vars: baseVars, metadata: { source: "payment-webhook" } });
      await sendEmailSilently({ templateId: "payment_receipt", to: order.customerEmail, toName: order.customerName, storeId: order.storeId, vars: baseVars, metadata: { source: "payment-webhook" } });
    } else if (order.status === "PENDING") {
      await sendEmailSilently({ templateId: "payment_pending", to: order.customerEmail, toName: order.customerName, storeId: order.storeId, vars: baseVars, metadata: { source: "payment-webhook" } });
    } else if (order.status === "FAILED") {
      await sendEmailSilently({ templateId: "payment_failed", to: order.customerEmail, toName: order.customerName, storeId: order.storeId, vars: baseVars, metadata: { source: "payment-webhook" } });
    }

    return NextResponse.json({ received: true, order, alert, dispatch });
  } catch {
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
