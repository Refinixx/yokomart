/**
 * Instant sale alert service — called when an order is paid (demo checkout or payment webhook).
 * Sends the premium YokaMart "New sale alert" email to the store owner and records it in the outbox.
 */

import { AnalyticsRepository, type OrderRecord, type SaleAlert } from "@/lib/repositories/analytics";
import { NotificationsRepository } from "@/lib/repositories/notifications";
import { sendEmailSilently } from "@/lib/services/email";

export interface SaleAlertDispatchResult {
  alert: SaleAlert;
  email: "sent" | "demo-logged" | "failed" | "skipped";
  push: "queued" | "demo-local" | "no-subscribers";
  devices: number;
}

export async function triggerSaleAlerts(order: OrderRecord): Promise<SaleAlertDispatchResult> {
  const alert = await AnalyticsRepository.pushSaleAlert(order);
  const devices = await NotificationsRepository.listByStore(order.storeId);
  const store = await AnalyticsRepository.getStoreInfo(order.storeId);

  const ownerEmail = process.env.SALE_ALERT_TO_EMAIL || store.ownerEmail || "owner@yokamart.com";
  const emailRecord = await sendEmailSilently({
    templateId: "new_sale_alert",
    to: ownerEmail,
    toName: store.ownerName,
    storeId: store.id,
    vars: {
      storeName: store.name,
      storeHandle: store.slug,
      firstName: store.ownerName.split(/\s+/)[0],
      ownerName: store.ownerName,
      customerName: order.customerName || "Guest customer",
      email: order.customerEmail,
      orderNumber: order.orderNumber,
      orderTotal: order.totalAmount,
      subtotal: order.totalAmount,
      discount: 0,
      tax: 0,
      shipping: 0,
      total: order.totalAmount,
      paymentMethod: "Paid online",
      deliveryMethod: "Standard delivery",
      time: new Date(order.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }),
      items: order.items.map((item) => ({
        productId: item.productId,
        name: item.name,
        meta: `Qty ${item.quantity}`,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
    },
    metadata: { orderId: order.id, orderNumber: order.orderNumber, kind: "sale-alert" },
  });

  const email: SaleAlertDispatchResult["email"] =
    emailRecord?.status === "sent" ? "sent" : emailRecord?.status === "failed" ? "failed" : "demo-logged";

  // TODO [DB CONNECT]: send Web Push with web-push + VAPID keys for every stored subscription.
  const push: SaleAlertDispatchResult["push"] =
    devices.length === 0 ? "no-subscribers" : process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ? "queued" : "demo-local";

  return { alert, email, push, devices: devices.length };
}
