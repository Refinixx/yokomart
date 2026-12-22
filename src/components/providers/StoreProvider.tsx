"use client";

/* eslint-disable react-hooks/set-state-in-effect -- localStorage is read after mount so server and client markup match */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Check, Info, X } from "lucide-react";
import { useCatalog } from "@/lib/store-catalog";
import { getZonePricing, type DeliverySettings } from "@/lib/delivery";
import { useRuntimeSettings, type SettingsState } from "@/lib/settings";
import {
  DEFAULT_DELIVERY_STATE,
  DELIVERY_STATE_STORAGE_KEY,
  getStateByCode,
  isValidStateCode,
  zoneForState,
  type NgZone,
} from "@/lib/nigeria";
import type { CartLine, Product, ToastMessage, ToastTone } from "@/lib/types";

export const FREE_SHIPPING_THRESHOLD = 150;
export const STANDARD_SHIPPING = 12;
export const PROMO_CODES: Record<string, { rate: number; label: string }> = {
  YOKA10: { rate: 0.1, label: "10% off your order" },
  WELCOME15: { rate: 0.15, label: "15% off your first order" },
};

interface AddOptions {
  color?: string;
  size?: string;
}

interface PromoResult {
  ok: boolean;
  message: string;
}

export interface DetailedCartLine extends CartLine {
  product: Product;
}

interface StoreContextValue {
  hydrated: boolean;
  settings: SettingsState;
  deliverySettings: DeliverySettings;
  cart: CartLine[];
  detailedCart: DetailedCartLine[];
  cartCount: number;
  subtotal: number;
  compareTotal: number;
  discount: number;
  tax: number;
  deliveryStandard: number;
  deliveryExpress: number;
  deliveryState: string;
  deliveryStateName: string;
  deliveryZone: NgZone;
  setDeliveryState: (code: string) => void;
  total: number;
  promo: string | null;
  promoRate: number;
  freeShippingRemaining: number;
  favorites: string[];
  cartOpen: boolean;
  quickViewProductId: string | null;
  toasts: ToastMessage[];
  openQuickView: (productId: string) => void;
  closeQuickView: () => void;
  addToCart: (productId: string, quantity?: number, options?: AddOptions) => void;
  updateQty: (lineId: string, quantity: number) => void;
  removeLine: (lineId: string) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
  applyPromo: (code: string) => PromoResult;
  removePromo: () => void;
  pushToast: (title: string, message?: string, tone?: ToastTone) => void;
  dismissToast: (id: number) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function makeLineId(productId: string, color?: string, size?: string): string {
  return [productId, color ?? "-", size ?? "-"].join("::");
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { settings, delivery: deliverySettings } = useRuntimeSettings();
  const { productMap } = useCatalog();
  const [hydrated, setHydrated] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [promo, setPromo] = useState<string | null>(null);
  const [deliveryState, setDeliveryStateValue] = useState(DEFAULT_DELIVERY_STATE);
  const [cartOpen, setCartOpen] = useState(false);
  const [quickViewProductId, setQuickViewProductId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastId = useRef(0);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const pushToast = useCallback(
    (title: string, message?: string, tone: ToastTone = "success") => {
      toastId.current += 1;
      const id = toastId.current;
      setToasts((current) => [...current.slice(-2), { id, title, message, tone }]);
      const timer = setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
        timers.current.delete(id);
      }, 3600);
      timers.current.set(id, timer);
    },
    [],
  );

  // Hydrate from localStorage after mount so server and client markup match.
  useEffect(() => {
    const storedCart = readJson<CartLine[]>("yokomart.cart.v1", []);
    const storedFavorites = readJson<string[]>("yokomart.favorites.v1", []);
    const storedPromo = readJson<string | null>("yokomart.promo.v1", null);
    if (Array.isArray(storedCart)) {
      setCart(
        storedCart.filter(
          (line) =>
            line &&
            typeof line.productId === "string" &&
            productMap[line.productId] &&
            typeof line.quantity === "number" &&
            line.quantity > 0,
        ),
      );
    }
    if (Array.isArray(storedFavorites)) {
      setFavorites(storedFavorites.filter((id) => typeof id === "string" && productMap[id]));
    }
    if (typeof storedPromo === "string" && PROMO_CODES[storedPromo]) setPromo(storedPromo);
    try {
      const storedState = window.localStorage.getItem(DELIVERY_STATE_STORAGE_KEY);
      if (storedState && isValidStateCode(storedState)) setDeliveryStateValue(storedState);
    } catch {
      // Storage unavailable — keep the default delivery location.
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem("yokomart.cart.v1", JSON.stringify(cart));
      window.localStorage.setItem("yokomart.favorites.v1", JSON.stringify(favorites));
      window.localStorage.setItem("yokomart.promo.v1", JSON.stringify(promo));
      window.localStorage.setItem(DELIVERY_STATE_STORAGE_KEY, deliveryState);
    } catch {
      // Storage can be unavailable in private mode; the cart simply stays in memory.
    }
  }, [cart, favorites, promo, deliveryState, hydrated]);

  useEffect(() => {
    if (!cartOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCartOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [cartOpen]);

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((timer) => clearTimeout(timer));
      map.clear();
    };
  }, []);

  const addToCart = useCallback(
    (productId: string, quantity = 1, options: AddOptions = {}) => {
      const product = productMap[productId];
      if (!product) return;
      const color = options.color ?? product.colors[0]?.name;
      const size = options.size ?? (product.sizes ? product.sizes[0] : undefined);
      const id = makeLineId(productId, color, size);
      const maxQty = Math.max(1, product.stock);
      const existing = cart.find((line) => line.id === id);
      const alreadyAtMax = Boolean(existing && existing.quantity >= maxQty);

      if (!alreadyAtMax) {
        setCart((current) => {
          const match = current.find((line) => line.id === id);
          if (match) {
            return current.map((line) =>
              line.id === id ? { ...line, quantity: Math.min(maxQty, match.quantity + quantity) } : line,
            );
          }
          return [
            ...current,
            { id, productId, quantity: Math.min(maxQty, Math.max(1, quantity)), color, size },
          ];
        });
      }

      setCartOpen(true);
      if (alreadyAtMax) {
        pushToast("Maximum quantity reached", `You can add up to ${maxQty} of this item.`, "info");
      } else {
        pushToast("Added to your bag", `${product.name}${size ? ` · ${size}` : ""}`, "success");
      }
    },
    [cart, pushToast, productMap],
  );

  const updateQty = useCallback((lineId: string, quantity: number) => {
    setCart((current) => {
      if (quantity <= 0) return current.filter((line) => line.id !== lineId);
      const line = current.find((entry) => entry.id === lineId);
      const product = line ? productMap[line.productId] : undefined;
      const maxQty = Math.max(1, product?.stock ?? 999);
      return current.map((entry) =>
        entry.id === lineId ? { ...entry, quantity: Math.min(Math.max(1, quantity), maxQty) } : entry,
      );
    });
  }, [productMap]);

  const removeLine = useCallback((lineId: string) => {
    setCart((current) => current.filter((line) => line.id !== lineId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setPromo(null);
  }, []);

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const openQuickView = useCallback((productId: string) => {
    if (!productMap[productId]) return;
    setCartOpen(false);
    setQuickViewProductId(productId);
  }, []);
  const closeQuickView = useCallback(() => setQuickViewProductId(null), []);
  const setDeliveryState = useCallback((code: string) => {
    if (isValidStateCode(code)) setDeliveryStateValue(code);
  }, []);

  const toggleFavorite = useCallback(
    (productId: string) => {
      const product = productMap[productId];
      if (!product) return;
      const exists = favorites.includes(productId);
      setFavorites((current) =>
        exists ? current.filter((id) => id !== productId) : [...current, productId],
      );
      pushToast(exists ? "Removed from favourites" : "Saved to favourites", product.name, exists ? "info" : "success");
    },
    [favorites, pushToast, productMap],
  );

  const isFavorite = useCallback((productId: string) => favorites.includes(productId), [favorites]);

  const applyPromo = useCallback((code: string): PromoResult => {
    if (!settings.woo.coupons) return { ok: false, message: "Promo codes are currently paused by the store." };
    const normalized = code.trim().toUpperCase();
    if (!normalized) return { ok: false, message: "Enter a promo code first." };
    if (!PROMO_CODES[normalized]) return { ok: false, message: "That code isn't valid. Try YOKA10." };
    setPromo(normalized);
    return { ok: true, message: `${PROMO_CODES[normalized].label} applied.` };
  }, [settings.woo.coupons]);

  const removePromo = useCallback(() => setPromo(null), []);

  const detailedCart = useMemo<DetailedCartLine[]>(
    () =>
      cart
        .map((line) => ({ ...line, product: productMap[line.productId] }))
        .filter((line): line is DetailedCartLine => Boolean(line.product)),
    [cart, productMap],
  );

  // Count distinct products in the bag — increasing the quantity of a product keeps it as one item.
  const cartCount = useMemo(() => new Set(cart.map((line) => line.productId)).size, [cart]);
  const subtotal = useMemo(
    () => detailedCart.reduce((sum, line) => sum + line.product.price * line.quantity, 0),
    [detailedCart],
  );
  const compareTotal = useMemo(
    () => detailedCart.reduce((sum, line) => sum + (line.product.compareAtPrice ?? line.product.price) * line.quantity, 0),
    [detailedCart],
  );
  const promoRate = promo && PROMO_CODES[promo] ? PROMO_CODES[promo].rate : 0;
  const discount = useMemo(() => Math.round(subtotal * promoRate * 100) / 100, [subtotal, promoRate]);
  const tax = useMemo(() => Math.round(Math.max(0, subtotal - discount) * 0.08 * 100) / 100, [subtotal, discount]);
  // Nigeria INEC zone pricing: fees and ETAs come from the admin Delivery settings.
  const baseDeliveryZone = useMemo(() => zoneForState(deliveryState), [deliveryState]);
  const deliveryZone = useMemo(() => {
    const pricing = getZonePricing(deliverySettings, baseDeliveryZone.id);
    return {
      ...baseDeliveryZone,
      standardFee: pricing.standardFee,
      expressFee: pricing.expressFee,
      eta: pricing.standardEta,
      expressEta: pricing.expressEta,
    };
  }, [baseDeliveryZone, deliverySettings]);
  const deliveryStateName = useMemo(() => getStateByCode(deliveryState).name, [deliveryState]);
  const deliveryStandard = subtotal === 0 ? 0 : deliveryZone.standardFee;
  const deliveryExpress = subtotal === 0 ? 0 : deliveryZone.expressFee;
  const total = Math.max(0, subtotal - discount + tax + deliveryStandard);
  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const value = useMemo<StoreContextValue>(
    () => ({
      hydrated,
      settings,
      deliverySettings,
      cart,
      detailedCart,
      cartCount,
      subtotal,
      compareTotal,
      discount,
      tax,
      deliveryStandard,
      deliveryExpress,
      deliveryState,
      deliveryStateName,
      deliveryZone,
      setDeliveryState,
      total,
      promo,
      promoRate,
      freeShippingRemaining,
      favorites,
      cartOpen,
      quickViewProductId,
      toasts,
      openQuickView,
      closeQuickView,
      addToCart,
      updateQty,
      removeLine,
      clearCart,
      openCart,
      closeCart,
      toggleFavorite,
      isFavorite,
      applyPromo,
      removePromo,
      pushToast,
      dismissToast,
    }),
    [
      hydrated,
      settings,
      deliverySettings,
      cart,
      detailedCart,
      cartCount,
      subtotal,
      compareTotal,
      discount,
      tax,
      deliveryStandard,
      deliveryExpress,
      deliveryState,
      deliveryStateName,
      deliveryZone,
      setDeliveryState,
      total,
      promo,
      promoRate,
      freeShippingRemaining,
      favorites,
      cartOpen,
      quickViewProductId,
      toasts,
      openQuickView,
      closeQuickView,
      addToCart,
      updateQty,
      removeLine,
      clearCart,
      openCart,
      closeCart,
      toggleFavorite,
      isFavorite,
      applyPromo,
      removePromo,
      pushToast,
      dismissToast,
    ],
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed top-4 left-1/2 z-[280] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col items-center gap-2.5 sm:top-6"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="animate-toast-center pointer-events-auto flex w-full items-start gap-3 rounded-[20px] border border-white/80 bg-white/95 p-3.5 text-left shadow-[0_24px_60px_-22px_rgba(25,18,72,0.5)] backdrop-blur-xl"
          >
            <span
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                toast.tone === "success"
                  ? "bg-lilac text-brand-deep"
                  : toast.tone === "error"
                    ? "bg-rose text-rose-600"
                    : "bg-sky text-blue-600"
              }`}
            >
              {toast.tone === "success" ? <Check className="h-4 w-4" /> : <Info className="h-4 w-4" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-ink">{toast.title}</p>
              {toast.message ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{toast.message}</p> : null}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-full p-1 text-muted transition hover:bg-mist hover:text-ink"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}
