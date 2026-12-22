"use client";

import { useSyncExternalStore } from "react";

export const VENDOR_STORE_KEY = "yokomart.vendor-store.v1";
export const VENDOR_STORE_UPDATED_EVENT = "yokomart:vendor-store-updated";

export type PlanId = "starter" | "pro";
export type BillingCycle = "monthly" | "yearly";

export interface VendorStore {
  id: string;
  name: string;
  handle: string;
  tagline: string;
  description: string;
  category: string;
  supportEmail: string;
  phone: string;
  city: string;
  accent: string;
  logoUrl: string;
  logoHeight: number;
  products: string[];
  plan: PlanId;
  billingCycle: BillingCycle;
  deliveryMode: "network" | "own";
  pickupEnabled: boolean;
  handlingTime: string;
  standardFee: number;
  expressFee: number;
  payments: string[];
  bank: { bankName: string; accountName: string; accountNumber: string };
  launchedAt: string;
}

export const EMPTY_VENDOR_STORE: VendorStore = {
  id: "",
  name: "",
  handle: "",
  tagline: "",
  description: "",
  category: "Fashion & merch",
  supportEmail: "",
  phone: "",
  city: "",
  accent: "emerald",
  logoUrl: "",
  logoHeight: 40,
  products: [],
  plan: "pro",
  billingCycle: "monthly",
  deliveryMode: "network",
  pickupEnabled: true,
  handlingTime: "Same day — order before 2pm WAT",
  standardFee: 3.5,
  expressFee: 6.5,
  payments: ["cards", "wallets", "transfer"],
  bank: { bankName: "YokaPay Demo Bank", accountName: "Yoka Custom Studio", accountNumber: "0123456789" },
  launchedAt: "",
};

/** Store plans billed in USD. Yearly billing gives 20% off 12 months. */
export const PLAN_PRICING: Record<PlanId, { name: string; monthly: number }> = {
  starter: { name: "Starter", monthly: 4 },
  pro: { name: "Merchant Pro", monthly: 15 },
};

export const YEARLY_DISCOUNT = 0.2;

export function planPrice(plan: PlanId, cycle: BillingCycle = "monthly") {
  const monthly = PLAN_PRICING[plan].monthly;
  const yearly = Math.round(monthly * 12 * (1 - YEARLY_DISCOUNT) * 100) / 100;
  const amount = cycle === "yearly" ? yearly : monthly;
  const perMonth = cycle === "yearly" ? Math.round((amount / 12) * 100) / 100 : monthly;
  const saved = cycle === "yearly" ? Math.round((monthly * 12 - amount) * 100) / 100 : 0;
  return {
    cycle,
    amount,
    perMonth,
    saved,
    unit: cycle === "yearly" ? "/ yr" : "/ mo",
    amountLabel: `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`,
  };
}

export function parseVendorStore(raw: string | null | undefined): VendorStore {
  if (!raw) return EMPTY_VENDOR_STORE;
  try {
    const parsed = JSON.parse(raw) as Partial<VendorStore>;
    return {
      ...EMPTY_VENDOR_STORE,
      ...parsed,
      plan: parsed.plan === "starter" ? "starter" : "pro",
      billingCycle: parsed.billingCycle === "yearly" ? "yearly" : "monthly",
      bank: { ...EMPTY_VENDOR_STORE.bank, ...(parsed.bank ?? {}) },
      products: Array.isArray(parsed.products) ? parsed.products : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
    };
  } catch {
    return EMPTY_VENDOR_STORE;
  }
}

export function loadVendorStore(): VendorStore {
  if (typeof window === "undefined") return EMPTY_VENDOR_STORE;
  try {
    return parseVendorStore(window.localStorage.getItem(VENDOR_STORE_KEY));
  } catch {
    return EMPTY_VENDOR_STORE;
  }
}

export function saveVendorStore(store: VendorStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VENDOR_STORE_KEY, JSON.stringify(store));
  } catch {
    // Storage unavailable — keep the in-memory wizard state.
  }
  window.dispatchEvent(new CustomEvent(VENDOR_STORE_UPDATED_EVENT));
}

let cachedRaw: string | null | undefined;
let cachedStore: VendorStore = EMPTY_VENDOR_STORE;

function getSnapshot(): VendorStore {
  if (typeof window === "undefined") return EMPTY_VENDOR_STORE;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(VENDOR_STORE_KEY);
  } catch {
    raw = null;
  }
  if (cachedRaw === raw && cachedRaw !== undefined) return cachedStore;
  cachedRaw = raw;
  cachedStore = parseVendorStore(raw);
  return cachedStore;
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === VENDOR_STORE_KEY) onChange();
  };
  window.addEventListener(VENDOR_STORE_UPDATED_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(VENDOR_STORE_UPDATED_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerSnapshot = () => EMPTY_VENDOR_STORE;

export function useVendorStore(): VendorStore {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
