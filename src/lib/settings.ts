"use client";

import { useMemo, useSyncExternalStore } from "react";
import { SETTINGS_SAVED_EVENT } from "@/lib/theme";
import {
  DELIVERY_STORAGE_KEY,
  DEFAULT_DELIVERY,
  parseDelivery,
  type DeliverySettings,
} from "@/lib/delivery";

export const SETTINGS_STORAGE_KEY = "yokomart.settings.v2";

export type MarqueeStyle = "default" | "accent" | "code";
export type MarqueeSpeed = "slow" | "normal" | "fast";

export interface MarqueeItem {
  id: string;
  text: string;
  style: MarqueeStyle;
  icon: string;
}

export interface MarqueeSettings {
  enabled: boolean;
  speed: MarqueeSpeed;
  separator: string;
  items: MarqueeItem[];
}

export interface CurrencyRow {
  code: string;
  symbol: string;
  name: string;
  rate: string;
  enabled: boolean;
}

export interface SettingsState {
  store: { name: string; email: string; phone: string; address: string; description: string; currency: string; timezone: string; orderPrefix: string };
  ui: { accent: string; density: "comfortable" | "compact"; radius: "soft" | "rounded" | "sharp"; theme: "light" | "warm" | "system"; sidebar: "expanded" | "compact"; showAnnouncement: boolean; reduceMotion: boolean };
  currencies: { autoSwitch: boolean; rounding: "none" | "nearest" | "ninetyNine"; position: "before" | "after"; decimals: "2" | "0"; rows: CurrencyRow[] };
  pos: { enabled: boolean; outlet: string; receiptPrefix: string; defaultPayment: "card" | "cash" | "split"; paper: "80mm" | "58mm"; cashDrawer: boolean; barcode: boolean; offline: boolean; autoPrint: boolean; lowStockAlert: boolean };
  astra: { preset: string; container: "full" | "boxed" | "contained"; header: "left" | "center" | "split"; sidebar: "none" | "left" | "right"; columns: "2" | "3" | "4"; perPage: string; stickyAddToCart: boolean; quickView: boolean; wishlist: boolean; breadcrumbs: boolean; saleBadge: "percent" | "text" | "both"; typography: "compact" | "balanced" | "expressive"; buttonShape: "pill" | "rounded" | "square" };
  woo: { enabled: boolean; storeUrl: string; syncProducts: boolean; syncInventory: boolean; syncOrders: boolean; syncCustomers: boolean; syncTax: boolean; taxDisplay: "incl" | "excl"; pricesEnteredWithTax: boolean; taxBase: "billing" | "store"; guestCheckout: boolean; accountCreation: boolean; coupons: boolean; stockManagement: boolean; holdStock: string; lowStock: string; outOfStock: string; apiVersion: string; syncInterval: string };
  payments: { cards: boolean; wallets: boolean; cod: boolean; bnpl: boolean; capture: "auto" | "manual"; threeDS: boolean; statementDescriptor: string; payoutSchedule: string };
  notifications: { newOrder: boolean; lowStock: boolean; payouts: boolean; weekly: boolean; abandonedBag: boolean; customerEmails: boolean; senderName: string; replyTo: string };
  marquee: MarqueeSettings;
}

export const DEFAULT_MARQUEE_ITEMS: MarqueeItem[] = [
  { id: "marquee-1", text: "Express delivery across all 36 states + FCT", style: "default", icon: "Truck" },
  { id: "marquee-2", text: "30-day free returns", style: "default", icon: "RotateCcw" },
  { id: "marquee-3", text: "New drops every Thursday", style: "accent", icon: "Sparkles" },
  { id: "marquee-4", text: "Curated for everyday life · delivered across Nigeria", style: "default", icon: "MapPin" },
  { id: "marquee-5", text: "Yoka Club members shop first", style: "accent", icon: "Star" },
  { id: "marquee-6", text: "WELCOME15 · 15% off your first order", style: "code", icon: "Tag" },
  { id: "marquee-7", text: "4.9/5 from 12,400+ happy shoppers", style: "default", icon: "Heart" },
];

export const DEFAULT_MARQUEE: MarqueeSettings = {
  enabled: true,
  speed: "normal",
  separator: "star",
  items: DEFAULT_MARQUEE_ITEMS,
};

export const DEFAULT_SETTINGS: SettingsState = {
  store: {
    name: "YokaMart",
    email: "hello@yokamart.com",
    phone: "+1 (718) 555-0142",
    address: "214 Maple Street, Brooklyn, NY 11201, United States",
    description: "Considered things for everyday life — tech, audio, fashion and home essentials, curated for easier shopping across Nigeria.",
    currency: "USD",
    timezone: "America/New_York (ET)",
    orderPrefix: "YM-",
  },
  ui: { accent: "emerald", density: "comfortable", radius: "rounded", theme: "warm", sidebar: "expanded", showAnnouncement: true, reduceMotion: false },
  currencies: {
    autoSwitch: true,
    rounding: "none",
    position: "before",
    decimals: "2",
    rows: [
      { code: "USD", symbol: "$", name: "US Dollar", rate: "1.00", enabled: true },
      { code: "EUR", symbol: "€", name: "Euro", rate: "0.92", enabled: true },
      { code: "GBP", symbol: "£", name: "British Pound", rate: "0.79", enabled: true },
      { code: "CAD", symbol: "C$", name: "Canadian Dollar", rate: "1.36", enabled: true },
      { code: "NGN", symbol: "₦", name: "Nigerian Naira", rate: "1580", enabled: false },
      { code: "JPY", symbol: "¥", name: "Japanese Yen", rate: "156", enabled: false },
      { code: "AUD", symbol: "A$", name: "Australian Dollar", rate: "1.52", enabled: false },
    ],
  },
  pos: { enabled: true, outlet: "Brooklyn Studio", receiptPrefix: "POS-", defaultPayment: "card", paper: "80mm", cashDrawer: true, barcode: true, offline: true, autoPrint: true, lowStockAlert: true },
  astra: { preset: "astra", container: "contained", header: "left", sidebar: "none", columns: "3", perPage: "12", stickyAddToCart: true, quickView: true, wishlist: true, breadcrumbs: true, saleBadge: "both", typography: "balanced", buttonShape: "pill" },
  woo: { enabled: true, storeUrl: "https://shop.yokamart.com", syncProducts: true, syncInventory: true, syncOrders: true, syncCustomers: false, syncTax: false, taxDisplay: "incl", pricesEnteredWithTax: true, taxBase: "billing", guestCheckout: true, accountCreation: true, coupons: true, stockManagement: true, holdStock: "60", lowStock: "10", outOfStock: "0", apiVersion: "wc/v3", syncInterval: "15" },
  payments: { cards: true, wallets: true, cod: false, bnpl: true, capture: "auto", threeDS: true, statementDescriptor: "YOKAMART", payoutSchedule: "weekly" },
  notifications: { newOrder: true, lowStock: true, payouts: true, weekly: false, abandonedBag: false, customerEmails: true, senderName: "YokaMart", replyTo: "support@yokamart.com" },
  marquee: DEFAULT_MARQUEE,
};

function normalizeMarquee(value: Partial<MarqueeSettings> | undefined): MarqueeSettings {
  const items = Array.isArray(value?.items)
    ? value.items
        .filter((item) => item && typeof item.text === "string" && item.text.trim().length > 0)
        .map((item, index) => ({
          id: typeof item.id === "string" && item.id ? item.id : `marquee-${index + 1}`,
          text: item.text,
          style: (item.style === "accent" || item.style === "code" ? item.style : "default") as MarqueeStyle,
          icon: typeof item.icon === "string" ? item.icon : "",
        }))
    : DEFAULT_MARQUEE_ITEMS;
  return {
    enabled: value?.enabled !== false,
    speed: value?.speed === "slow" || value?.speed === "fast" ? value.speed : "normal",
    separator: typeof value?.separator === "string" && value.separator ? value.separator : "star",
    items: items.length > 0 ? items : DEFAULT_MARQUEE_ITEMS,
  };
}

export function parseSettings(raw: string | null | undefined): SettingsState {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed = JSON.parse(raw) as Partial<SettingsState>;
    return {
      store: { ...DEFAULT_SETTINGS.store, ...(parsed.store ?? {}) },
      ui: { ...DEFAULT_SETTINGS.ui, ...(parsed.ui ?? {}) },
      currencies: {
        ...DEFAULT_SETTINGS.currencies,
        ...(parsed.currencies ?? {}),
        rows: Array.isArray(parsed.currencies?.rows) && parsed.currencies.rows.length > 0 ? parsed.currencies.rows : DEFAULT_SETTINGS.currencies.rows,
      },
      pos: { ...DEFAULT_SETTINGS.pos, ...(parsed.pos ?? {}) },
      astra: { ...DEFAULT_SETTINGS.astra, ...(parsed.astra ?? {}) },
      woo: { ...DEFAULT_SETTINGS.woo, ...(parsed.woo ?? {}) },
      payments: { ...DEFAULT_SETTINGS.payments, ...(parsed.payments ?? {}) },
      notifications: { ...DEFAULT_SETTINGS.notifications, ...(parsed.notifications ?? {}) },
      marquee: normalizeMarquee(parsed.marquee),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function loadSettings(): SettingsState {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    return parseSettings(window.localStorage.getItem(SETTINGS_STORAGE_KEY));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

let cachedSettingsRaw: string | null | undefined;
let cachedSettingsSnapshot: SettingsState = DEFAULT_SETTINGS;
let cachedDeliveryRaw: string | null | undefined;
let cachedDeliverySnapshot: DeliverySettings = DEFAULT_DELIVERY;

function getSettingsSnapshot(): SettingsState {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (cachedSettingsRaw === raw && cachedSettingsRaw !== undefined) return cachedSettingsSnapshot;
  cachedSettingsRaw = raw;
  cachedSettingsSnapshot = parseSettings(raw);
  return cachedSettingsSnapshot;
}

function getDeliverySnapshot(): DeliverySettings {
  if (typeof window === "undefined") return DEFAULT_DELIVERY;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(DELIVERY_STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (cachedDeliveryRaw === raw && cachedDeliveryRaw !== undefined) return cachedDeliverySnapshot;
  cachedDeliveryRaw = raw;
  if (!raw) {
    cachedDeliverySnapshot = DEFAULT_DELIVERY;
    return cachedDeliverySnapshot;
  }
  try {
    cachedDeliverySnapshot = parseDelivery(JSON.parse(raw) as Partial<DeliverySettings>);
  } catch {
    cachedDeliverySnapshot = DEFAULT_DELIVERY;
  }
  return cachedDeliverySnapshot;
}

function subscribeRuntimeSettings(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === SETTINGS_STORAGE_KEY || event.key === DELIVERY_STORAGE_KEY) onChange();
  };
  window.addEventListener(SETTINGS_SAVED_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(SETTINGS_SAVED_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerSettings = () => DEFAULT_SETTINGS;
const getServerDelivery = () => DEFAULT_DELIVERY;

export function useSettings(): SettingsState {
  return useSyncExternalStore(subscribeRuntimeSettings, getSettingsSnapshot, getServerSettings);
}

export function useDeliverySettings(): DeliverySettings {
  return useSyncExternalStore(subscribeRuntimeSettings, getDeliverySnapshot, getServerDelivery);
}

export function useRuntimeSettings(): { settings: SettingsState; delivery: DeliverySettings } {
  const settings = useSettings();
  const delivery = useDeliverySettings();
  return useMemo(() => ({ settings, delivery }), [settings, delivery]);
}
