"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "@/components/providers/StoreProvider";
import { getOrCreateSessionId, useStoreTracker } from "@/hooks/useStoreTracker";
import { PRODUCTS } from "@/lib/products";
import { normalizeStoreId, type OrderItemRecord } from "@/lib/analytics-types";
import { getAuthSession } from "@/lib/auth";
import { triggerEmail } from "@/lib/email-trigger";
import { useStoreRegistry } from "@/lib/stores";

interface TrackOrderPaidInput {
  orderId: string;
  totalAmount: number;
  customerEmail: string;
  customerName?: string;
  items: OrderItemRecord[];
}

interface StoreTrackingContextValue {
  storeId: string;
  trackProductView: (productId: string, productName: string) => void;
  trackAddToCart: (productId: string, productName: string, cartValue: number) => void;
  trackBeginCheckout: (cartValue: number) => void;
  trackCartUpdate: (cartValue: number, productId?: string, productName?: string) => void;
  trackOrderPaid: (input: TrackOrderPaidInput) => Promise<void>;
}

const StoreTrackingContext = createContext<StoreTrackingContextValue | null>(null);

export function useStoreTracking(): StoreTrackingContextValue | null {
  return useContext(StoreTrackingContext);
}

/**
 * Shared storefront wrapper: sends page views, product views, cart value updates,
 * checkout starts, 30-second heartbeats and paid-order events for the active store.
 * The flagship account (store-yokamart) reports to the canonical `store_main` id.
 */
export default function StoreTrackingProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { hydrated, cartCount, total, subtotal, discount, tax, deliveryStandard, detailedCart } = useStore();
  const registry = useStoreRegistry();
  const activeAccount = registry.accounts.find((account) => account.id === registry.activeId) ?? registry.accounts[0] ?? null;
  const storeId = normalizeStoreId(activeAccount?.id ?? "store-yokamart");
  const { setLiveContext, trackProductView, trackAddToCart, trackBeginCheckout, trackCartUpdate } = useStoreTracker(storeId);

  // Product views + live product context follow the current route.
  useEffect(() => {
    const match = pathname.match(/^\/product\/([^/?#]+)/);
    const product = match ? PRODUCTS.find((item) => item.slug === match[1]) : undefined;
    setLiveContext({ productId: product?.id, productName: product?.name });
    if (product) trackProductView(product.id, product.name);
  }, [pathname, setLiveContext, trackProductView]);

  // Keep the live cart value + active-cart status synced on every cart change.
  const cartSignatureRef = useRef("");
  useEffect(() => {
    if (!hydrated) return;
    setLiveContext({ cartValue: total });
    const signature = `${cartCount}|${total.toFixed(2)}`;
    if (cartSignatureRef.current === signature) return;
    cartSignatureRef.current = signature;
    const firstProduct = detailedCart[0]?.product;
    if (cartCount > 0) {
      trackAddToCart(firstProduct?.id ?? "", firstProduct?.name ?? "", total);
    } else {
      trackCartUpdate(0);
    }
  }, [hydrated, cartCount, total, detailedCart, setLiveContext, trackAddToCart, trackCartUpdate]);

  // Entering checkout with items in the bag fires BEGIN_CHECKOUT (per cart total).
  const checkoutSignatureRef = useRef("");
  useEffect(() => {
    if (!hydrated || !pathname.startsWith("/checkout") || cartCount === 0) return;
    const signature = `${pathname}|${total.toFixed(2)}`;
    if (checkoutSignatureRef.current === signature) return;
    checkoutSignatureRef.current = signature;
    setLiveContext({ cartValue: total });
    trackBeginCheckout(total);
  }, [hydrated, pathname, cartCount, total, setLiveContext, trackBeginCheckout]);

  // Leaving checkout with unpaid items sends a friendly abandoned-checkout reminder email.
  const previousPathRef = useRef(pathname);
  useEffect(() => {
    const wasCheckout = previousPathRef.current.startsWith("/checkout");
    const isCheckout = pathname.startsWith("/checkout");
    previousPathRef.current = pathname;
    if (!wasCheckout || isCheckout || !hydrated || cartCount === 0) return;
    const session = getAuthSession();
    if (!session?.email) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "https://yokamart.com";
    triggerEmail("abandoned_checkout", session.email, {
      toName: session.name,
      storeId,
      vars: {
        appUrl: origin,
        firstName: session.name.split(/\s+/)[0],
        customerName: session.name,
        email: session.email,
        items: detailedCart.map((line) => ({
          productId: line.product.id,
          name: line.product.name,
          meta: [line.color, line.size].filter(Boolean).join(" · ") || line.product.category,
          quantity: line.quantity,
          unitPrice: line.product.price,
        })),
        subtotal,
        discount,
        tax,
        shipping: deliveryStandard,
        total,
        orderTotal: total,
        abandonedUrl: `${origin}/checkout`,
      },
      source: "abandoned-checkout",
    });
  }, [pathname, hydrated, cartCount, detailedCart, subtotal, discount, tax, deliveryStandard, total, storeId]);

  const trackOrderPaid = useCallback(
    async (input: TrackOrderPaidInput) => {
      try {
        await fetch("/api/analytics/order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          body: JSON.stringify({
            storeId,
            sessionId: getOrCreateSessionId(),
            orderNumber: input.orderId,
            totalAmount: input.totalAmount,
            customerEmail: input.customerEmail,
            customerName: input.customerName,
            items: input.items,
          }),
        });
      } catch {
        // Analytics must never block the demo checkout flow.
      }
    },
    [storeId],
  );

  const value = useMemo<StoreTrackingContextValue>(
    () => ({ storeId, trackProductView, trackAddToCart, trackBeginCheckout, trackCartUpdate, trackOrderPaid }),
    [storeId, trackProductView, trackAddToCart, trackBeginCheckout, trackCartUpdate, trackOrderPaid],
  );

  return <StoreTrackingContext.Provider value={value}>{children}</StoreTrackingContext.Provider>;
}
