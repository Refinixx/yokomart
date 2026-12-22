"use client";

export const SALE_ALERTS_EVENT = "yokomart:sale-alerts-changed";

export function saleAlertsStorageKey(storeId: string): string {
  return `yokomart.sale-alerts.${storeId}`;
}

export function isSaleAlertsEnabled(storeId: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.localStorage.getItem(saleAlertsStorageKey(storeId)) !== "1") return false;
    return typeof Notification !== "undefined" && Notification.permission === "granted";
  } catch {
    return false;
  }
}

export function setSaleAlertsEnabled(storeId: string, enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (enabled) window.localStorage.setItem(saleAlertsStorageKey(storeId), "1");
    else window.localStorage.removeItem(saleAlertsStorageKey(storeId));
  } catch {
    // storage unavailable — still notify listeners in this tab
  }
  window.dispatchEvent(new CustomEvent(SALE_ALERTS_EVENT, { detail: { storeId, enabled } }));
}

/** Shows a lock-screen / desktop notification through the PWA service worker (falls back to Notification). */
export async function showSaleAlertOnDevice(alert: {
  id: string;
  title: string;
  message: string;
  orderNumber?: string;
  amount?: number;
  url?: string;
}): Promise<void> {
  if (typeof window === "undefined" || typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const url = alert.url || "/admin/analytics?tab=live";
  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.ready;
      const target = registration.active ?? navigator.serviceWorker.controller;
      if (target) {
        target.postMessage({ type: "SHOW_SALE_ALERT", payload: { ...alert, url } });
        return;
      }
    }
  } catch {
    // fall through to the Notification constructor
  }
  try {
    const notification = new Notification(alert.title, {
      body: alert.message,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: alert.id,
    });
    notification.onclick = () => {
      window.focus();
      window.location.href = url;
    };
  } catch {
    // notification display is best-effort
  }
}
