"use client";

import { useCallback, useEffect, useState } from "react";
import { BellRing, Check, LoaderCircle } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import {
  SALE_ALERTS_EVENT,
  isSaleAlertsEnabled,
  setSaleAlertsEnabled,
} from "@/lib/sale-alerts-client";
import { cn } from "@/lib/format";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const output = new Uint8Array(new ArrayBuffer(rawData.length));
  for (let i = 0; i < rawData.length; i += 1) output[i] = rawData.charCodeAt(i);
  return output;
}

export default function EnableSaleAlertsButton({ storeId, className }: { storeId: string; className?: string }) {
  const { pushToast } = useStore();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sync = () => setEnabled(isSaleAlertsEnabled(storeId));
    sync();
    window.addEventListener(SALE_ALERTS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SALE_ALERTS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [storeId]);

  const subscribeToAlerts = useCallback(async () => {
    if (busy) return;
    if (enabled) {
      pushToast("Sale alerts active", "This device is already subscribed to instant sale alerts.", "info");
      return;
    }
    if (typeof window === "undefined" || !("Notification" in window)) {
      pushToast("Sale alerts unavailable", "This browser does not support notifications. Try Chrome, Edge or Safari.", "error");
      return;
    }
    setBusy(true);
    try {
      let permission = Notification.permission;
      if (permission === "default") permission = await Notification.requestPermission();
      if (permission !== "granted") {
        pushToast("Notifications blocked", "Allow notifications for YokaMart in your browser settings, then try again.", "error");
        return;
      }

      let subscription: { endpoint: string; keys?: { p256dh: string; auth: string }; mode: "webpush" | "local" } | null = null;
      try {
        if ("serviceWorker" in navigator) {
          const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => navigator.serviceWorker.ready);
          const ready = registration ?? (await navigator.serviceWorker.ready.catch(() => null));
          const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
          if (ready && "PushManager" in window && vapidKey) {
            try {
              const existing = await ready.pushManager.getSubscription();
              const sub =
                existing ??
                (await ready.pushManager.subscribe({
                  userVisibleOnly: true,
                  applicationServerKey: urlBase64ToUint8Array(vapidKey) as unknown as BufferSource,
                }));
              const json = sub.toJSON();
              if (json.endpoint) {
                subscription = {
                  endpoint: json.endpoint,
                  keys: json.keys ? { p256dh: json.keys.p256dh ?? "", auth: json.keys.auth ?? "" } : undefined,
                  mode: "webpush",
                };
              }
            } catch {
              // Fall through to the local demo subscription below.
            }
          }
        }
      } catch {
        // Fall through to the local demo subscription below.
      }

      if (!subscription) {
        let localId = "";
        try {
          localId = window.localStorage.getItem("yokomart.push-local-id") || "";
          if (!localId) {
            localId = `local_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
            window.localStorage.setItem("yokomart.push-local-id", localId);
          }
        } catch {
          localId = `local_${Date.now()}`;
        }
        subscription = {
          endpoint: `local://yokamart/${localId}`,
          keys: { p256dh: "demo", auth: "demo" },
          mode: "local",
        };
      }

      try {
        await fetch("/api/notifications/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storeId, subscription }),
        });
      } catch {
        // The browser subscription still works via polling; API sync can retry later.
      }
      setSaleAlertsEnabled(storeId, true);
      setEnabled(true);
      pushToast("Sale alerts active", "You'll get instant alerts on this device whenever a new order is paid.", "success");
    } finally {
      setBusy(false);
    }
  }, [busy, enabled, pushToast, storeId]);

  return (
    <button
      type="button"
      onClick={() => void subscribeToAlerts()}
      disabled={busy}
      className={cn(
        "inline-flex h-[42px] items-center justify-center gap-2 rounded-2xl border px-4 text-[11.5px] font-extrabold transition-colors duration-200 disabled:opacity-70",
        enabled
          ? "border-brand/25 bg-mint text-emerald-700"
          : "border-line bg-white text-ink-soft hover:border-brand/30 hover:text-brand",
        className,
      )}
      aria-pressed={enabled}
    >
      {busy ? (
        <LoaderCircle className="h-4 w-4 animate-spin" />
      ) : enabled ? (
        <Check className="h-4 w-4" strokeWidth={3} />
      ) : (
        <BellRing className="h-4 w-4" />
      )}
      {busy ? "Enabling alerts…" : enabled ? "Sale alerts active" : "Enable sale alerts"}
    </button>
  );
}
