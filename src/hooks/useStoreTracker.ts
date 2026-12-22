"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { EventType, TrackPayload } from "@/lib/analytics-types";

const SESSION_KEY = "platform_session_id";

/** Stable per-tab shopper session id used by live analytics and checkout attribution. */
export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    let sessionId = window.sessionStorage.getItem(SESSION_KEY);
    if (!sessionId) {
      sessionId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(SESSION_KEY, sessionId);
    }
    return sessionId;
  } catch {
    return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getExternalReferrer(): string {
  if (typeof document === "undefined") return "direct";
  try {
    const raw = document.referrer;
    if (!raw) return "direct";
    const url = new URL(raw);
    if (url.origin === window.location.origin) return "direct";
    return url.hostname || raw;
  } catch {
    return "direct";
  }
}

export interface TrackerExtra {
  path?: string;
  productId?: string;
  productName?: string;
  cartValue?: number;
  referrer?: string;
}

interface LiveContext {
  cartValue?: number;
  productId?: string;
  productName?: string;
}

export function useStoreTracker(storeId: string) {
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const contextRef = useRef<LiveContext>({});
  const referrerRef = useRef("direct");

  useEffect(() => {
    referrerRef.current = getExternalReferrer();
  }, []);

  const setLiveContext = useCallback((context: LiveContext) => {
    contextRef.current = { ...contextRef.current, ...context };
  }, []);

  const sendEvent = useCallback(
    (eventType: EventType, extra?: TrackerExtra) => {
      if (!storeId || typeof window === "undefined") return;
      const payload: TrackPayload = {
        storeId,
        sessionId: getOrCreateSessionId(),
        eventType,
        path: extra?.path ?? pathRef.current,
        referrer: extra?.referrer ?? referrerRef.current,
      };
      const cartValue = extra?.cartValue ?? contextRef.current.cartValue;
      const productId = extra?.productId ?? contextRef.current.productId;
      const productName = extra?.productName ?? contextRef.current.productName;
      if (typeof cartValue === "number" && Number.isFinite(cartValue)) payload.cartValue = Math.max(0, cartValue);
      if (productId) payload.productId = productId;
      if (productName) payload.productName = productName;

      try {
        if (navigator.sendBeacon) {
          const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
          if (navigator.sendBeacon("/api/analytics/track", blob)) return;
        }
      } catch {
        // fall through to fetch keepalive
      }
      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => undefined);
    },
    [storeId],
  );

  // 1. Track page navigation (every storefront route).
  useEffect(() => {
    pathRef.current = pathname;
    sendEvent("PAGE_VIEW");
  }, [pathname, sendEvent]);

  // 2. Heartbeat every 30s while the tab is visible → powers exact Active Users Online (60s window).
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") sendEvent("HEARTBEAT");
    }, 30000);
    return () => window.clearInterval(interval);
  }, [sendEvent]);

  const trackProductView = useCallback(
    (productId: string, productName: string) => sendEvent("PRODUCT_VIEW", { productId, productName }),
    [sendEvent],
  );
  const trackAddToCart = useCallback(
    (productId: string, productName: string, cartValue: number) =>
      sendEvent("ADD_TO_CART", { productId, productName, cartValue }),
    [sendEvent],
  );
  const trackBeginCheckout = useCallback(
    (cartValue: number) => sendEvent("BEGIN_CHECKOUT", { cartValue }),
    [sendEvent],
  );
  const trackCartUpdate = useCallback(
    (cartValue: number, productId?: string, productName?: string) => {
      if (cartValue > 0) sendEvent("ADD_TO_CART", { cartValue, productId, productName });
      else sendEvent("HEARTBEAT", { cartValue: 0 });
    },
    [sendEvent],
  );

  return {
    sendEvent,
    setLiveContext,
    trackProductView,
    trackAddToCart,
    trackBeginCheckout,
    trackCartUpdate,
  };
}
