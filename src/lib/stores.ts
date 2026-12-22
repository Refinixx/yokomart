"use client";

import { useSyncExternalStore } from "react";
import {
  EMPTY_VENDOR_STORE,
  VENDOR_STORE_KEY,
  parseVendorStore,
  planPrice,
  saveVendorStore,
  type BillingCycle,
  type PlanId,
  type VendorStore,
} from "@/lib/vendor-store";

export const STORE_ACCOUNTS_KEY = "yokomart.store-accounts.v1";
export const ACTIVE_STORE_KEY = "yokomart.active-store.v1";
export const STORE_ACCOUNTS_EVENT = "yokomart:store-accounts-updated";

export type ReviewStatus = "approved" | "pending" | "flagged";

export interface StoreOwner {
  fullName: string;
  email: string;
  phone: string;
  password?: string;
  idType: string;
  idNumber: string;
}

export interface StoreAccount {
  id: string;
  role: "owner" | "seller";
  owner: StoreOwner;
  store: VendorStore;
  registeredAt: string;
  verified: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  guidelinesAcceptedAt: string;
  bestPracticesAccepted: boolean;
  termsAcceptedAt: string;
  reviewStatus: ReviewStatus;
  lastReviewedAt?: string;
}

export interface StoreRegistrationInput {
  owner: StoreOwner;
  store: {
    name: string;
    handle: string;
    category: string;
    tagline?: string;
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

function makeStore(overrides: Partial<VendorStore>): VendorStore {
  return {
    ...EMPTY_VENDOR_STORE,
    ...overrides,
    bank: { ...EMPTY_VENDOR_STORE.bank, ...(overrides.bank ?? {}) },
    products: overrides.products ? [...overrides.products] : [...EMPTY_VENDOR_STORE.products],
    payments: overrides.payments ? [...overrides.payments] : [...EMPTY_VENDOR_STORE.payments],
  };
}

function normalizeAccount(raw: Partial<StoreAccount>): StoreAccount {
  const store = makeStore({ ...(raw.store ?? {}), id: raw.store?.id || raw.id || "store-unknown" });
  return {
    id: raw.id || store.id,
    role: raw.role === "seller" || (raw.role === undefined && (raw.id || store.id) !== "store-yokamart" && (raw.id || store.id) !== "store-yoka-custom") ? "seller" : "owner",
    owner: {
      fullName: raw.owner?.fullName || "Store owner",
      email: raw.owner?.email || store.supportEmail || "owner@yokamart.com",
      phone: raw.owner?.phone || store.phone || "",
      password: raw.owner?.password,
      idType: raw.owner?.idType || "NIN",
      idNumber: raw.owner?.idNumber || "",
    },
    store,
    registeredAt: raw.registeredAt || new Date().toISOString(),
    verified: raw.verified ?? true,
    emailVerified: raw.emailVerified ?? true,
    phoneVerified: raw.phoneVerified ?? true,
    guidelinesAcceptedAt: raw.guidelinesAcceptedAt || raw.registeredAt || "",
    bestPracticesAccepted: raw.bestPracticesAccepted ?? true,
    termsAcceptedAt: raw.termsAcceptedAt || raw.registeredAt || "",
    reviewStatus: raw.reviewStatus === "approved" || raw.reviewStatus === "flagged" ? raw.reviewStatus : "pending",
    lastReviewedAt: raw.lastReviewedAt,
  };
}

function seedAccounts(): StoreAccount[] {
  const flagshipProducts = ["p-01", "p-02", "p-03", "p-06", "p-10", "p-12", "p-14", "p-22"];
  return [
    {
      id: "store-yokamart",
      role: "owner",
      owner: {
        fullName: "Williams Progress",
        email: "williams@yokamart.com",
        phone: "+234 801 234 5678",
        idType: "NIN",
        idNumber: "6334198201",
      },
      store: makeStore({
        id: "store-yokamart",
        name: "YokaMart",
        handle: "yokamart",
        tagline: "Good design. Good prices. All in one place.",
        description: "YokaMart is the flagship store and marketplace for considered tech, audio, fashion and home essentials — curated in Lagos and delivered across all 36 states + FCT.",
        category: "Everything",
        supportEmail: "hello@yokamart.com",
        phone: "+234 801 234 5678",
        city: "Lagos, Nigeria",
        accent: "emerald",
        logoUrl: "/logo/yokomart-wordmark.svg",
        logoHeight: 40,
        products: flagshipProducts,
        plan: "pro",
        billingCycle: "monthly",
        deliveryMode: "network",
        pickupEnabled: true,
        handlingTime: "Same day (order before 2pm WAT)",
        standardFee: 3.5,
        expressFee: 6.5,
        payments: ["cards", "wallets", "transfer"],
        launchedAt: "2026-11-02T09:00:00.000Z",
      }),
      registeredAt: "2026-11-02T09:00:00.000Z",
      verified: true,
      emailVerified: true,
      phoneVerified: true,
      guidelinesAcceptedAt: "2026-11-02T09:00:00.000Z",
      bestPracticesAccepted: true,
      termsAcceptedAt: "2026-11-02T09:00:00.000Z",
      reviewStatus: "approved",
      lastReviewedAt: "2026-11-04T10:20:00.000Z",
    },
    {
      id: "store-thread-and-sole",
      role: "seller",
      owner: {
        fullName: "Adaeze Okafor",
        email: "adaeze@threadandsole.ng",
        phone: "+234 806 442 1903",
        idType: "NIN",
        idNumber: "4471290356",
      },
      store: makeStore({
        id: "store-thread-and-sole",
        name: "Thread & Sole Lagos",
        handle: "thread-and-sole",
        tagline: "Hand-finished footwear and everyday staples from Lagos.",
        description: "Thread & Sole curates breathable everyday footwear and wardrobe staples made with Lagos artisans.",
        category: "Fashion & merch",
        supportEmail: "hello@threadandsole.ng",
        phone: "+234 806 442 1903",
        city: "Lagos, Nigeria",
        accent: "rose",
        logoUrl: "/logo/yokomart-wordmark.svg",
        logoHeight: 36,
        products: ["p-03", "p-19", "p-05", "p-16", "p-21"],
        plan: "starter",
        billingCycle: "monthly",
        deliveryMode: "network",
        pickupEnabled: true,
        handlingTime: "Next business day",
        standardFee: 3.2,
        expressFee: 5.8,
        payments: ["cards", "transfer", "cod"],
        launchedAt: "2026-11-18T12:30:00.000Z",
      }),
      registeredAt: "2026-11-18T12:30:00.000Z",
      verified: true,
      emailVerified: true,
      phoneVerified: true,
      guidelinesAcceptedAt: "2026-11-18T12:30:00.000Z",
      bestPracticesAccepted: true,
      termsAcceptedAt: "2026-11-18T12:30:00.000Z",
      reviewStatus: "approved",
      lastReviewedAt: "2026-11-20T09:10:00.000Z",
    },
    {
      id: "store-pulse-and-page",
      role: "seller",
      owner: {
        fullName: "Tunde Bakare",
        email: "tunde@pulseandpage.co",
        phone: "+234 809 118 7742",
        idType: "Driver's licence",
        idNumber: "FCT-8827134",
      },
      store: makeStore({
        id: "store-pulse-and-page",
        name: "Pulse & Page Studio",
        handle: "pulse-and-page",
        tagline: "Desk gear, audio and stationery for deep work days.",
        description: "Pulse & Page Studio equips remote teams and creators with focused desk essentials, keyboards and audio.",
        category: "Tech & gadgets",
        supportEmail: "studio@pulseandpage.co",
        phone: "+234 809 118 7742",
        city: "Abuja, Nigeria",
        accent: "blue",
        logoUrl: "/logo/yokomart-wordmark.svg",
        logoHeight: 42,
        products: ["p-01", "p-07", "p-08", "p-10", "p-12", "p-14", "p-15", "p-17"],
        plan: "pro",
        billingCycle: "yearly",
        deliveryMode: "network",
        pickupEnabled: true,
        handlingTime: "Same day (order before 2pm WAT)",
        standardFee: 4,
        expressFee: 7,
        payments: ["cards", "wallets", "transfer", "bnpl"],
        launchedAt: "2026-12-01T08:15:00.000Z",
      }),
      registeredAt: "2026-12-01T08:15:00.000Z",
      verified: true,
      emailVerified: true,
      phoneVerified: true,
      guidelinesAcceptedAt: "2026-12-01T08:15:00.000Z",
      bestPracticesAccepted: true,
      termsAcceptedAt: "2026-12-01T08:15:00.000Z",
      reviewStatus: "approved",
      lastReviewedAt: "2026-12-03T13:40:00.000Z",
    },
    {
      id: "store-glowlane-naturals",
      role: "seller",
      owner: {
        fullName: "Chiamaka Eze",
        email: "chiamaka@glowlane.ng",
        phone: "+234 703 900 4821",
        idType: "NIN",
        idNumber: "5530182746",
      },
      store: makeStore({
        id: "store-glowlane-naturals",
        name: "GlowLane Naturals",
        handle: "glowlane-naturals",
        tagline: "Small-batch skincare built on gentle botanicals.",
        description: "GlowLane Naturals makes gentle, small-batch skincare and body rituals blended in Enugu.",
        category: "Beauty & care",
        supportEmail: "care@glowlane.ng",
        phone: "+234 703 900 4821",
        city: "Enugu, Nigeria",
        accent: "amber",
        logoUrl: "/logo/yokomart-wordmark.svg",
        logoHeight: 38,
        products: ["p-12", "p-18"],
        plan: "starter",
        billingCycle: "yearly",
        deliveryMode: "own",
        pickupEnabled: false,
        handlingTime: "1-2 business days",
        standardFee: 2.5,
        expressFee: 4.5,
        payments: ["transfer"],
        launchedAt: "",
      }),
      registeredAt: "2026-12-12T15:05:00.000Z",
      verified: true,
      emailVerified: true,
      phoneVerified: true,
      guidelinesAcceptedAt: "2026-12-12T15:05:00.000Z",
      bestPracticesAccepted: false,
      termsAcceptedAt: "2026-12-12T15:05:00.000Z",
      reviewStatus: "pending",
    },
    {
      id: "store-naija-kicks-hub",
      role: "seller",
      owner: {
        fullName: "Ibrahim Musa",
        email: "ibrahim@naijakicks.ng",
        phone: "+234 815 771 2094",
        idType: "NIN",
        idNumber: "8812460375",
      },
      store: makeStore({
        id: "store-naija-kicks-hub",
        name: "Naija Kicks Hub",
        handle: "naija-kicks-hub",
        tagline: "Street-ready sneakers and everyday runners.",
        description: "Naija Kicks Hub brings curated everyday sneakers and runners to shoppers across Nigeria.",
        category: "Fashion & merch",
        supportEmail: "orders@naijakicks.ng",
        phone: "+234 815 771 2094",
        city: "Port Harcourt, Nigeria",
        accent: "purple",
        logoUrl: "/logo/yokomart-wordmark.svg",
        logoHeight: 36,
        products: ["p-03", "p-04", "p-05", "p-21"],
        plan: "starter",
        billingCycle: "monthly",
        deliveryMode: "network",
        pickupEnabled: true,
        handlingTime: "Next business day",
        standardFee: 3.5,
        expressFee: 6,
        payments: ["cards", "transfer"],
        launchedAt: "2026-12-08T11:45:00.000Z",
      }),
      registeredAt: "2026-12-08T11:45:00.000Z",
      verified: true,
      emailVerified: true,
      phoneVerified: true,
      guidelinesAcceptedAt: "2026-12-08T11:45:00.000Z",
      bestPracticesAccepted: false,
      termsAcceptedAt: "2026-12-08T11:45:00.000Z",
      reviewStatus: "flagged",
    },
  ];
}

let cachedAccountsRaw: string | null | undefined;
let cachedAccounts: StoreAccount[] | null = null;
let cachedRegistry: { accounts: StoreAccount[]; activeId: string } | null = null;

function ensureAccounts(): StoreAccount[] {
  if (typeof window === "undefined") return [];
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORE_ACCOUNTS_KEY);
  } catch {
    raw = null;
  }
  if (raw === cachedAccountsRaw && cachedAccounts) return cachedAccounts;
  let accounts: StoreAccount[] = [];
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<StoreAccount>[];
      if (Array.isArray(parsed) && parsed.length > 0) accounts = parsed.map(normalizeAccount);
    } catch {
      accounts = [];
    }
  }
  if (accounts.length === 0) {
    accounts = seedAccounts();
    // Carry an already-launched demo store into the registry so nothing is lost.
    try {
      const existingRaw = window.localStorage.getItem(VENDOR_STORE_KEY);
      if (existingRaw) {
        const existing = parseVendorStore(existingRaw);
        const idx = accounts.findIndex((account) => account.id === existing.id);
        if (idx >= 0 && existing.launchedAt) {
          accounts[idx] = {
            ...accounts[idx],
            store: { ...accounts[idx].store, ...existing },
          };
        }
      }
    } catch {
      // ignore malformed legacy storage
    }
    try {
      raw = JSON.stringify(accounts);
      window.localStorage.setItem(STORE_ACCOUNTS_KEY, raw);
    } catch {
      raw = null;
    }
  }
  cachedAccountsRaw = raw;
  cachedAccounts = accounts;
  return accounts;
}

function readActiveId(accounts: StoreAccount[]): string {
  if (typeof window === "undefined") return "";
  let id = "";
  try {
    id = window.localStorage.getItem(ACTIVE_STORE_KEY) || "";
  } catch {
    id = "";
  }
  if (id && accounts.some((account) => account.id === id)) return id;
  const first = accounts[0]?.id || "";
  if (first) {
    try {
      window.localStorage.setItem(ACTIVE_STORE_KEY, first);
    } catch {
      // ignore unavailable storage
    }
  }
  return first;
}

function invalidate() {
  cachedRegistry = null;
}

function emit() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(STORE_ACCOUNTS_EVENT));
}

function writeAccounts(accounts: StoreAccount[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORE_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // storage unavailable - keep in-memory cache
  }
  cachedAccountsRaw = JSON.stringify(accounts);
  cachedAccounts = accounts;
  invalidate();
  emit();
}

function getRegistrySnapshot(): { accounts: StoreAccount[]; activeId: string } {
  if (typeof window === "undefined") return { accounts: [], activeId: "" };
  const accounts = ensureAccounts();
  const activeId = readActiveId(accounts);
  if (cachedRegistry && cachedRegistry.activeId === activeId) return cachedRegistry;
  cachedRegistry = { accounts, activeId };
  return cachedRegistry;
}

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === STORE_ACCOUNTS_KEY || event.key === ACTIVE_STORE_KEY || event.key === VENDOR_STORE_KEY) {
      if (event.key === STORE_ACCOUNTS_KEY) {
        cachedAccountsRaw = undefined;
        cachedAccounts = null;
      }
      invalidate();
      onChange();
    }
  };
  window.addEventListener(STORE_ACCOUNTS_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(STORE_ACCOUNTS_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const SERVER_REGISTRY = { accounts: [] as StoreAccount[], activeId: "" };
const getServerRegistry = () => SERVER_REGISTRY;

/** Live registry of every store owner/account that opened a Yoka Store in this browser. */
export function useStoreRegistry() {
  return useSyncExternalStore(subscribe, getRegistrySnapshot, getServerRegistry);
}

export function getStoreAccounts(): StoreAccount[] {
  if (typeof window === "undefined") return [];
  return getRegistrySnapshot().accounts;
}

export function getActiveStoreAccount(): StoreAccount | null {
  if (typeof window === "undefined") return null;
  const { accounts, activeId } = getRegistrySnapshot();
  return accounts.find((account) => account.id === activeId) ?? accounts[0] ?? null;
}

/** Register a brand-new seller store after verification passes. Returns the created account. */
export function registerStoreAccount(input: StoreRegistrationInput): StoreAccount {
  const accounts = ensureAccounts();
  const baseSlug = slugify(input.store.handle || input.store.name) || "my-store";
  let storeId = `store-${baseSlug}`;
  let counter = 1;
  while (accounts.some((account) => account.id === storeId) || accounts.some((account) => account.store.handle === baseSlug && counter === 1 && account.id === storeId)) {
    storeId = `store-${baseSlug}-${String(counter + 1).padStart(2, "0")}`;
    counter += 1;
  }
  const now = new Date().toISOString();
  const store = makeStore({
    id: storeId,
    name: input.store.name.trim(),
    handle: baseSlug,
    tagline: input.store.tagline?.trim() || "Independent finds, delivered across Nigeria.",
    description: `${input.store.name.trim()} is a new independent store on YokaMart, set up in Merchant Studio.`,
    category: input.store.category || "Everything",
    supportEmail: input.owner.email.trim(),
    phone: input.owner.phone.trim(),
    city: "Lagos, Nigeria",
    accent: "emerald",
    logoUrl: "/logo/yokomart-wordmark.svg",
    logoHeight: 40,
    products: ["p-01", "p-03", "p-10", "p-12", "p-22", "p-23"],
    plan: "pro",
    billingCycle: "monthly",
    deliveryMode: "network",
    pickupEnabled: true,
    handlingTime: "Same day (order before 2pm WAT)",
    standardFee: 3.5,
    expressFee: 6.5,
    payments: ["cards", "wallets", "transfer"],
    launchedAt: "",
  });
  const account: StoreAccount = {
    id: storeId,
    role: "seller",
    owner: {
      fullName: input.owner.fullName.trim(),
      email: input.owner.email.trim(),
      phone: input.owner.phone.trim(),
      password: input.owner.password,
      idType: input.owner.idType,
      idNumber: input.owner.idNumber.trim(),
    },
    store,
    registeredAt: now,
    verified: true,
    emailVerified: true,
    phoneVerified: true,
    guidelinesAcceptedAt: now,
    bestPracticesAccepted: true,
    termsAcceptedAt: now,
    reviewStatus: "pending",
  };
  const next = [account, ...accounts];
  writeAccounts(next);
  // Open their unique workspace, make them active and prefill the store builder.
  try {
    window.localStorage.setItem(ACTIVE_STORE_KEY, account.id);
    window.localStorage.setItem("yokomart.store-draft.v1", JSON.stringify(store));
  } catch {
    // ignore
  }
  cachedRegistry = { accounts: next, activeId: account.id };
  saveVendorStore(store);
  emit();
  return account;
}

/** Switch the active store workspace (used by the platform owner to open any store's admin). */
export function setActiveStoreAccount(id: string): StoreAccount | null {
  const accounts = ensureAccounts();
  const account = accounts.find((item) => item.id === id);
  if (!account) return null;
  try {
    window.localStorage.setItem(ACTIVE_STORE_KEY, account.id);
  } catch {
    // ignore
  }
  cachedRegistry = { accounts, activeId: account.id };
  saveVendorStore(account.store);
  emit();
  return account;
}

/** Keep the active registered account in sync when the store builder saves/launches a store. */
export function syncActiveStoreAccount(store: VendorStore): void {
  const accounts = ensureAccounts();
  let idx = accounts.findIndex((account) => account.id === store.id);
  if (idx < 0) idx = accounts.findIndex((account) => account.id === readActiveId(accounts));
  if (idx < 0) return;
  const current = accounts[idx];
  const mergedStore = makeStore({ ...current.store, ...store, id: current.id });
  if (JSON.stringify(current.store) === JSON.stringify(mergedStore)) return;
  const next = [...accounts];
  next[idx] = { ...current, store: mergedStore };
  writeAccounts(next);
}

/** Platform owner review workflow for guidelines + best practices. */
export function markStoreReviewed(id: string, status: ReviewStatus): void {
  const accounts = ensureAccounts();
  const idx = accounts.findIndex((account) => account.id === id);
  if (idx < 0) return;
  const next = [...accounts];
  next[idx] = { ...accounts[idx], reviewStatus: status, lastReviewedAt: new Date().toISOString() };
  writeAccounts(next);
}

export interface ComplianceCheck {
  label: string;
  ok: boolean;
  copy: string;
}

export function accountGuidelineChecks(account: StoreAccount): ComplianceCheck[] {
  const { store } = account;
  return [
    { label: "Identity verified", ok: account.verified && account.emailVerified && account.phoneVerified, copy: "Owner email, phone and ID verified" },
    { label: "Authentic catalog", ok: store.products.length > 0, copy: `${store.products.length} product${store.products.length === 1 ? "" : "s"} listed` },
    { label: "Transparent delivery", ok: store.standardFee > 0 && store.expressFee > 0, copy: "Standard & express fees published" },
    { label: "Support contact", ok: Boolean(store.supportEmail.trim() && store.phone.trim()), copy: "Store email and phone on file" },
    { label: "Guidelines & terms accepted", ok: Boolean(account.guidelinesAcceptedAt && account.termsAcceptedAt), copy: "Community guidelines and seller terms" },
  ];
}

export function accountBestPracticeChecks(account: StoreAccount): ComplianceCheck[] {
  const { store } = account;
  return [
    { label: "Complete store profile", ok: Boolean(store.name.trim() && store.handle.trim() && store.tagline.trim() && store.description.trim() && store.logoUrl.trim()), copy: "Name, handle, story and logo" },
    { label: "Launch-ready catalog", ok: store.products.length >= 4, copy: `${store.products.length} of 4 minimum products` },
    { label: "Payment choices", ok: store.payments.length >= 2, copy: `${store.payments.length} payment method${store.payments.length === 1 ? "" : "s"} enabled` },
    { label: "Delivery & pickup setup", ok: store.deliveryMode === "network" || store.pickupEnabled, copy: store.deliveryMode === "network" ? "Zone delivery configured" : "Own dispatch configured" },
    { label: "Live storefront", ok: Boolean(store.launchedAt), copy: store.launchedAt ? "Store is live" : "Not launched yet" },
    { label: "Reviewed by platform", ok: account.reviewStatus === "approved", copy: account.reviewStatus === "approved" ? "Approved by platform owner" : account.reviewStatus === "flagged" ? "Flagged for follow-up" : "Awaiting platform review" },
  ];
}

export function accountComplianceScore(account: StoreAccount): number {
  const checks = [...accountGuidelineChecks(account), ...accountBestPracticeChecks(account)];
  const passed = checks.filter((check) => check.ok).length;
  return Math.round((passed / checks.length) * 100);
}

export function accountPlanSummary(account: StoreAccount): { planName: string; priceLabel: string; monthlyLabel: string; planId: PlanId; cycle: BillingCycle } {
  const planId: PlanId = account.store.plan === "starter" ? "starter" : "pro";
  const cycle: BillingCycle = account.store.billingCycle === "yearly" ? "yearly" : "monthly";
  const pricing = planPrice(planId, cycle);
  return {
    planId,
    cycle,
    planName: planId === "pro" ? "Merchant Pro" : "Starter",
    priceLabel: `${pricing.amountLabel}${cycle === "yearly" ? "/yr" : "/mo"}`,
    monthlyLabel: `${pricing.amountLabel}${cycle === "yearly" ? "/year" : "/month"}`,
  };
}
