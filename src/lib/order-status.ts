import type { AdminOrder, OrderStatus, PaymentStatus } from "./admin-data";

export interface OrderOverride {
  status: OrderStatus;
  payment?: PaymentStatus;
  updatedAt: string;
}

export type OrderOverrides = Record<string, OrderOverride>;

export const ORDER_STATUS_KEY = "yokomart.order-status.v1";
export const ORDER_STATUS_EVENT = "yokomart:order-status";

export function loadOrderOverrides(): OrderOverrides {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(ORDER_STATUS_KEY);
    const parsed = raw ? (JSON.parse(raw) as OrderOverrides) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveOrderOverride(orderId: string, override: OrderOverride): OrderOverrides {
  const current = loadOrderOverrides();
  const next: OrderOverrides = { ...current, [orderId]: override };
  try {
    window.localStorage.setItem(ORDER_STATUS_KEY, JSON.stringify(next));
  } catch {
    // Storage can be unavailable in private browsing; state still updates in this tab.
  }
  window.dispatchEvent(new CustomEvent(ORDER_STATUS_EVENT, { detail: next }));
  return next;
}

export type StorePaymentState = "Paid" | "Pending" | "Refunded";

export function paymentStateFor(order: AdminOrder): Extract<PaymentStatus, "Paid" | "Pending" | "Refunded"> {
  return order.payment === "Paid" ? "Paid" : order.payment === "Pending" ? "Pending" : "Refunded";
}
