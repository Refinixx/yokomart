"use client";

import { useSyncExternalStore } from "react";
import { getStoreAccounts, setActiveStoreAccount, type StoreAccount } from "@/lib/stores";

export const AUTH_STORAGE_KEY = "yokomart.auth.v1";
export const AUTH_UPDATED_EVENT = "yokomart:auth-updated";
export const CUSTOMERS_KEY = "yokomart.customers.v1";
export const SIGNUP_PREFILL_KEY = "yokomart.signup-prefill.v1";

export type AuthRole = "customer" | "owner";
export type SocialProvider = "google" | "facebook";

export interface AuthSession {
  role: AuthRole;
  name: string;
  email: string;
  storeAccountId?: string;
  provider?: "email" | SocialProvider;
  signedInAt: string;
}

export interface CustomerAccount {
  name: string;
  email: string;
  phone?: string;
  password: string;
  joinedAt: string;
}

export interface SignupPrefill {
  fullName: string;
  email: string;
  password: string;
}

const SEED_CUSTOMERS: CustomerAccount[] = [
  {
    name: "Alex Morgan",
    email: "alex.morgan@example.com",
    phone: "+234 801 555 0142",
    password: "Yokamart#2026",
    joinedAt: "2026-11-05T10:00:00.000Z",
  },
];

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalize(raw: unknown): AuthSession | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<AuthSession>;
  if (!value.email || typeof value.email !== "string") return null;
  return {
    role: value.role === "owner" ? "owner" : "customer",
    name: typeof value.name === "string" && value.name.trim() ? value.name.trim() : nameFromEmail(value.email),
    email: value.email.trim(),
    storeAccountId: typeof value.storeAccountId === "string" ? value.storeAccountId : undefined,
    provider: value.provider === "google" || value.provider === "facebook" ? value.provider : "email",
    signedInAt: typeof value.signedInAt === "string" ? value.signedInAt : new Date().toISOString(),
  };
}

let cachedRaw: string | null | undefined;
let cachedSession: AuthSession | null = null;

function readRaw(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(AUTH_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getSnapshot(): AuthSession | null {
  const raw = readRaw();
  if (raw === cachedRaw) return cachedSession;
  cachedRaw = raw;
  if (!raw) {
    cachedSession = null;
    return null;
  }
  try {
    cachedSession = normalize(JSON.parse(raw));
  } catch {
    cachedSession = null;
  }
  return cachedSession;
}

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === AUTH_STORAGE_KEY) {
      cachedRaw = undefined;
      onChange();
    }
  };
  const onLocal = () => {
    cachedRaw = undefined;
    onChange();
  };
  window.addEventListener(AUTH_UPDATED_EVENT, onLocal);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(AUTH_UPDATED_EVENT, onLocal);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerSnapshot = () => null;

export function nameFromEmail(email: string): string {
  const clean = email.trim().toLowerCase();
  if (clean === "alex.morgan@example.com") return "Alex Morgan";
  if (clean === "williams@yokamart.com") return "Williams Progress";
  const local = clean.split("@")[0] || "YokaMart member";
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "YokaMart member";
}

export function getAuthSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  return getSnapshot();
}

export function saveAuthSession(input: Omit<AuthSession, "signedInAt"> & { signedInAt?: string }): AuthSession {
  const session: AuthSession = { ...input, signedInAt: input.signedInAt || new Date().toISOString() };
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // storage can be unavailable in private mode; keep session in memory
  }
  cachedRaw = JSON.stringify(session);
  cachedSession = session;
  window.dispatchEvent(new CustomEvent(AUTH_UPDATED_EVENT));
  return session;
}

export function clearAuthSession(): void {
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // ignore
  }
  cachedRaw = undefined;
  cachedSession = null;
  window.dispatchEvent(new CustomEvent(AUTH_UPDATED_EVENT));
}

export function useAuthSession(): AuthSession | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Customer accounts live beside the store registry in this browser (demo persistence). */
export function getCustomerAccounts(): CustomerAccount[] {
  if (typeof window === "undefined") return [];
  let customers: CustomerAccount[] = [];
  try {
    const raw = window.localStorage.getItem(CUSTOMERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CustomerAccount>[];
      if (Array.isArray(parsed)) {
        customers = parsed
          .filter((item) => item && typeof item.email === "string" && typeof item.password === "string")
          .map((item) => ({
            name: typeof item.name === "string" && item.name.trim() ? item.name.trim() : nameFromEmail(item.email as string),
            email: (item.email as string).trim().toLowerCase(),
            phone: typeof item.phone === "string" ? item.phone : undefined,
            password: item.password as string,
            joinedAt: typeof item.joinedAt === "string" ? item.joinedAt : new Date().toISOString(),
          }));
      }
    }
  } catch {
    customers = [];
  }
  if (customers.length === 0) {
    customers = SEED_CUSTOMERS.map((item) => ({ ...item }));
    try {
      window.localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
    } catch {
      // ignore storage failures
    }
  }
  return customers;
}

function writeCustomers(customers: CustomerAccount[]): void {
  try {
    window.localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
  } catch {
    // ignore storage failures
  }
}

export const DEMO_PASSWORDS = {
  customer: "Yokamart#2026",
  owner: "Yokamart#2026",
};

export type AuthResult =
  | { ok: true; session: AuthSession; account?: StoreAccount }
  | { ok: false; error: string; field?: "name" | "email" | "password" | "confirmPassword" | "terms" };

export function attemptCustomerLogin(email: string, password: string): AuthResult {
  const clean = email.trim().toLowerCase();
  const customers = getCustomerAccounts();
  const customer = customers.find((item) => item.email.toLowerCase() === clean);
  if (!customer) {
    const ownsStore = getStoreAccounts().some((account) => account.owner.email.trim().toLowerCase() === clean);
    return {
      ok: false,
      field: "email",
      error: ownsStore
        ? "This email belongs to a store owner account. Switch to Store owner to sign in."
        : "No customer account matches that email. Create one to get started.",
    };
  }
  if (password !== customer.password) {
    return { ok: false, field: "password", error: "Incorrect password. Demo password for the seeded customer is Yokamart#2026." };
  }
  const session = saveAuthSession({ role: "customer", name: customer.name, email: customer.email, provider: "email" });
  return { ok: true, session };
}

export function registerCustomerAccount(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): AuthResult {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (name.length < 2) return { ok: false, field: "name", error: "Enter your full name." };
  if (!EMAIL_PATTERN.test(email)) return { ok: false, field: "email", error: "Enter a valid email address." };
  if (input.password.length < 6) return { ok: false, field: "password", error: "Use at least 6 characters." };
  const customers = getCustomerAccounts();
  if (customers.some((item) => item.email.toLowerCase() === email)) {
    return { ok: false, field: "email", error: "An account with this email already exists. Sign in instead." };
  }
  const ownsStore = getStoreAccounts().some((account) => account.owner.email.trim().toLowerCase() === email);
  if (ownsStore) {
    return { ok: false, field: "email", error: "This email is already used by a store owner account. Switch to Store owner to sign in." };
  }
  const customer: CustomerAccount = {
    name,
    email,
    phone: input.phone?.trim() || undefined,
    password: input.password,
    joinedAt: new Date().toISOString(),
  };
  writeCustomers([...customers, customer]);
  const session = saveAuthSession({ role: "customer", name: customer.name, email: customer.email, provider: "email" });
  return { ok: true, session };
}

export function attemptOwnerLogin(email: string, password: string): AuthResult {
  const clean = email.trim().toLowerCase();
  const accounts = getStoreAccounts();
  const account = accounts.find((item) => item.owner.email.trim().toLowerCase() === clean);
  if (!account) {
    const isCustomer = getCustomerAccounts().some((item) => item.email.toLowerCase() === clean);
    return {
      ok: false,
      field: "email",
      error: isCustomer
        ? "This email belongs to a customer account. Switch to Customer to sign in."
        : "No store account matches that email. Create your store to get started.",
    };
  }
  const expected = account.owner.password || DEMO_PASSWORDS.owner;
  if (password !== expected) {
    return { ok: false, field: "password", error: "Incorrect password. Demo password for seeded stores is Yokamart#2026." };
  }
  if (!account.verified) {
    return { ok: false, field: "email", error: "Your seller verification is still pending. Finish registration first." };
  }
  setActiveStoreAccount(account.id);
  const session = saveAuthSession({
    role: "owner",
    name: account.owner.fullName,
    email: account.owner.email,
    storeAccountId: account.id,
    provider: "email",
  });
  return { ok: true, session, account };
}

export function signInWithSocial(provider: SocialProvider, role: AuthRole): AuthSession | null {
  if (role === "owner") {
    const accounts = getStoreAccounts();
    const account = accounts.find((item) => item.id === "store-yokamart") ?? accounts[0];
    if (!account) return null;
    setActiveStoreAccount(account.id);
    return saveAuthSession({
      role: "owner",
      name: account.owner.fullName,
      email: account.owner.email,
      storeAccountId: account.id,
      provider,
    });
  }
  const customer = getCustomerAccounts().find((item) => item.email === "alex.morgan@example.com") ?? getCustomerAccounts()[0];
  if (!customer) return null;
  return saveAuthSession({ role: "customer", name: customer.name, email: customer.email, provider });
}

export function sanitizeNextPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  try {
    value = decodeURIComponent(value);
  } catch {
    // keep the raw value when it is not URI encoded
  }
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (/^\/(login|signup)(\/|\?|$)/.test(value)) return null;
  return value;
}

export function ownerDestination(account: StoreAccount, next?: string | null): string {
  const ownDashboard = `/admin?store=${encodeURIComponent(account.id)}`;
  const clean = sanitizeNextPath(next);
  if (!clean || !clean.startsWith("/admin")) return ownDashboard;
  if (clean.startsWith("/admin/register-store") || clean.startsWith("/admin/create-store")) return ownDashboard;
  // Store owners only ever land in their own workspace; the main administrator can deep-link.
  if (account.role !== "owner") return ownDashboard;
  return clean;
}

export function customerDestination(next?: string | null): string {
  const clean = sanitizeNextPath(next);
  if (!clean) return "/account";
  if (clean.startsWith("/admin")) return "/account";
  return clean;
}

export function ownerSignupDestination(): string {
  return "/admin/register-store?from=signup";
}

export function saveSignupPrefill(prefill: SignupPrefill): void {
  try {
    window.localStorage.setItem(SIGNUP_PREFILL_KEY, JSON.stringify(prefill));
  } catch {
    // ignore storage failures
  }
}

export function consumeSignupPrefill(): SignupPrefill | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SIGNUP_PREFILL_KEY);
    if (!raw) return null;
    window.localStorage.removeItem(SIGNUP_PREFILL_KEY);
    const parsed = JSON.parse(raw) as Partial<SignupPrefill>;
    if (typeof parsed.fullName !== "string" || typeof parsed.email !== "string" || typeof parsed.password !== "string") return null;
    return { fullName: parsed.fullName, email: parsed.email, password: parsed.password };
  } catch {
    return null;
  }
}

/** Persist a customer's updated email in the local customer registry (and active customer session). */
export function updateCustomerAccountEmail(currentEmail: string, nextEmail: string, name?: string): void {
  if (typeof window === "undefined") return;
  const next = nextEmail.trim().toLowerCase();
  const current = currentEmail.trim().toLowerCase();
  if (!next) return;
  const customers = getCustomerAccounts();
  const index = customers.findIndex((item) => item.email.toLowerCase() === current);
  if (index >= 0) {
    customers[index] = {
      ...customers[index],
      email: next,
      name: name?.trim() || customers[index].name,
    };
    writeCustomers(customers);
  }
  const session = getAuthSession();
  if (session?.role === "customer" && session.email.trim().toLowerCase() === current) {
    saveAuthSession({ ...session, email: next, name: name?.trim() || session.name });
  }
}

/** Persist a customer's new password in the local customer registry. */
export function updateCustomerAccountPassword(email: string, password: string): void {
  if (typeof window === "undefined") return;
  const clean = email.trim().toLowerCase();
  const customers = getCustomerAccounts();
  const index = customers.findIndex((item) => item.email.toLowerCase() === clean);
  if (index < 0) return;
  const next = [...customers];
  next[index] = { ...next[index], password };
  writeCustomers(next);
}
