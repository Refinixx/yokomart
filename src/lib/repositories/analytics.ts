/**
 * Analytics repository — live in-memory implementation with the exact contracts
 * the database layer will expose. Replace each TODO [DB CONNECT] block with the
 * Prisma/SQL queries from prisma/schema.prisma when the database is connected.
 */

import { PRODUCTS } from "@/lib/products";
import {
  FLAGSHIP_STORE_ID,
  normalizeStoreId,
  type FunnelStage,
  type LiveSession,
  type LiveSessionStatus,
  type OrderItemRecord,
  type OrderRecord,
  type OrderStatus,
  type PeriodMetrics,
  type PlatformOwnerAnalytics,
  type ProductMetric,
  type SaleAlert,
  type ShopperLocation,
  type StoreAnalyticsResponse,
  type StoreLeaderboardRow,
  type TrackPayload,
  type TrafficSourceMetric,
  type TrendPoint,
} from "@/lib/analytics-types";

export * from "@/lib/analytics-types";

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const MAX_EVENTS = 20000;
const BASE_REGISTERED_USERS = 1284;
const PLATFORM_COMMISSION_RATE = 0.04;

interface StoreRecord {
  id: string;
  name: string;
  slug: string;
  ownerEmail: string;
  ownerName: string;
  plan: "starter" | "pro";
  isPlatformMain: boolean;
  category: string;
  createdAt: number;
  seeded: boolean;
}

interface StoredEvent extends TrackPayload {
  storeId: string;
  timestamp: number;
}

interface SeedProfile {
  sessions: number;
  todayOrders: number;
  weekOrders: number;
  monthOrders: number;
  abandoned: number;
  dormant?: boolean;
  oldOrders?: number;
}

const SEED_STORES: StoreRecord[] = [
  {
    id: FLAGSHIP_STORE_ID,
    name: "YokaMart",
    slug: "yokamart",
    ownerEmail: "williams@yokamart.com",
    ownerName: "Williams Progress",
    plan: "pro",
    isPlatformMain: true,
    category: "Everything",
    createdAt: Date.now() - 55 * DAY_MS,
    seeded: true,
  },
  {
    id: "store-thread-and-sole",
    name: "Thread & Sole Lagos",
    slug: "thread-and-sole",
    ownerEmail: "adaeze@threadandsole.ng",
    ownerName: "Adaeze Okafor",
    plan: "starter",
    isPlatformMain: false,
    category: "Fashion & merch",
    createdAt: Date.now() - 36 * DAY_MS,
    seeded: true,
  },
  {
    id: "store-pulse-and-page",
    name: "Pulse & Page Studio",
    slug: "pulse-and-page",
    ownerEmail: "tunde@pulseandpage.co",
    ownerName: "Tunde Bakare",
    plan: "pro",
    isPlatformMain: false,
    category: "Tech & gadgets",
    createdAt: Date.now() - 24 * DAY_MS,
    seeded: true,
  },
  {
    id: "store-naija-kicks-hub",
    name: "Naija Kicks Hub",
    slug: "naija-kicks-hub",
    ownerEmail: "ibrahim@naijakicks.ng",
    ownerName: "Ibrahim Musa",
    plan: "starter",
    isPlatformMain: false,
    category: "Fashion & merch",
    createdAt: Date.now() - 16 * DAY_MS,
    seeded: true,
  },
  {
    id: "store-glowlane-naturals",
    name: "GlowLane Naturals",
    slug: "glowlane-naturals",
    ownerEmail: "chiamaka@glowlane.ng",
    ownerName: "Chiamaka Eze",
    plan: "starter",
    isPlatformMain: false,
    category: "Beauty & care",
    createdAt: Date.now() - 60 * DAY_MS,
    seeded: true,
  },
];

const SEED_PROFILES: Record<string, SeedProfile> = {
  [FLAGSHIP_STORE_ID]: { sessions: 2400, todayOrders: 6, weekOrders: 32, monthOrders: 142, abandoned: 4 },
  "store-thread-and-sole": { sessions: 520, todayOrders: 1, weekOrders: 5, monthOrders: 18, abandoned: 1 },
  "store-pulse-and-page": { sessions: 760, todayOrders: 2, weekOrders: 9, monthOrders: 26, abandoned: 2 },
  "store-naija-kicks-hub": { sessions: 330, todayOrders: 0, weekOrders: 2, monthOrders: 9, abandoned: 1 },
  "store-glowlane-naturals": { sessions: 90, todayOrders: 0, weekOrders: 0, monthOrders: 0, abandoned: 0, dormant: true, oldOrders: 7 },
};

const STORE_PRODUCT_IDS: Record<string, string[]> = {
  "store-thread-and-sole": ["p-03", "p-19", "p-05", "p-16", "p-21"],
  "store-pulse-and-page": ["p-01", "p-07", "p-08", "p-10", "p-12", "p-14", "p-15", "p-17"],
  "store-glowlane-naturals": ["p-12", "p-18"],
  "store-naija-kicks-hub": ["p-03", "p-04", "p-05", "p-21"],
};

const ORDER_PREFIX: Record<string, string> = {
  [FLAGSHIP_STORE_ID]: "YM",
  "store-thread-and-sole": "TS",
  "store-pulse-and-page": "PP",
  "store-naija-kicks-hub": "NK",
  "store-glowlane-naturals": "GL",
};

const ORDER_BASE: Record<string, number> = {
  [FLAGSHIP_STORE_ID]: 48000,
  "store-thread-and-sole": 31000,
  "store-pulse-and-page": 22000,
  "store-naija-kicks-hub": 27000,
  "store-glowlane-naturals": 15000,
};

const SHOPPER_LOCATIONS: ShopperLocation[] = [
  { city: "Lagos", country: "Nigeria", countryCode: "NG", lat: 6.52, lng: 3.38 },
  { city: "Abuja", country: "Nigeria", countryCode: "NG", lat: 9.08, lng: 7.49 },
  { city: "Port Harcourt", country: "Nigeria", countryCode: "NG", lat: 4.82, lng: 7.03 },
  { city: "Kano", country: "Nigeria", countryCode: "NG", lat: 12.0, lng: 8.52 },
  { city: "Accra", country: "Ghana", countryCode: "GH", lat: 5.6, lng: -0.19 },
  { city: "Nairobi", country: "Kenya", countryCode: "KE", lat: -1.29, lng: 36.82 },
  { city: "Johannesburg", country: "South Africa", countryCode: "ZA", lat: -26.2, lng: 28.05 },
  { city: "London", country: "United Kingdom", countryCode: "GB", lat: 51.51, lng: -0.13 },
  { city: "New York", country: "United States", countryCode: "US", lat: 40.71, lng: -74.01 },
  { city: "Toronto", country: "Canada", countryCode: "CA", lat: 43.65, lng: -79.38 },
  { city: "Berlin", country: "Germany", countryCode: "DE", lat: 52.52, lng: 13.4 },
  { city: "Dubai", country: "United Arab Emirates", countryCode: "AE", lat: 25.2, lng: 55.27 },
  { city: "Mumbai", country: "India", countryCode: "IN", lat: 19.08, lng: 72.88 },
  { city: "Singapore", country: "Singapore", countryCode: "SG", lat: 1.35, lng: 103.82 },
  { city: "Sydney", country: "Australia", countryCode: "AU", lat: -33.87, lng: 151.21 },
  { city: "Sao Paulo", country: "Brazil", countryCode: "BR", lat: -23.55, lng: -46.63 },
];

function locationForSession(sessionId: string): ShopperLocation {
  // Demo IP geolocation: deterministic per session; swap for edge/IP geolocation when the DB is connected.
  const nigerian = SHOPPER_LOCATIONS.slice(0, 4);
  const global = SHOPPER_LOCATIONS.slice(4);
  const roll = hashString(`${sessionId}:geo`) % 100;
  if (roll < 40) return nigerian[hashString(`${sessionId}:ng`) % nigerian.length];
  return global[hashString(`${sessionId}:global`) % global.length];
}

const CUSTOMERS = [
  { name: "Ava Thompson", email: "ava.thompson@example.com" },
  { name: "Chinedu Kalu", email: "chinedu.kalu@example.com" },
  { name: "Amaka Okafor", email: "amaka.okafor@example.com" },
  { name: "Tunde Adebayo", email: "tunde.adebayo@example.com" },
  { name: "Zainab Bello", email: "zainab.bello@example.com" },
  { name: "Daniel Mensah", email: "daniel.mensah@example.com" },
  { name: "Ngozi Eze", email: "ngozi.eze@example.com" },
  { name: "Femi Ogunleye", email: "femi.ogunleye@example.com" },
];

const memoryEvents: StoredEvent[] = [];
const orders: OrderRecord[] = [];
const saleAlerts: SaleAlert[] = [];
const stores: StoreRecord[] = SEED_STORES.map((store) => ({ ...store }));

/* --------------------------------- helpers --------------------------------- */

function startOfLocalDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function usd(amount: number): string {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function normalizeTrafficSource(referrer?: string | null): string {
  const value = (referrer ?? "").trim().toLowerCase();
  if (!value || value === "direct" || value === "none" || value.startsWith("/")) return "Direct";
  if (/instagram|facebook|fb\.com|tiktok|twitter|x\.com|pinterest|linkedin|snapchat|threads|youtube|social/.test(value)) {
    return "Instagram / Social";
  }
  if (/google\./.test(value)) return "Google Search";
  if (/^https?:\/\/(localhost|127\.0\.0\.1)/.test(value)) return "Direct";
  return "Referral";
}

function catalogFor(storeId: string) {
  const ids = STORE_PRODUCT_IDS[storeId];
  if (!ids) return PRODUCTS;
  const selected = PRODUCTS.filter((product) => ids.includes(product.id));
  return selected.length > 0 ? selected : PRODUCTS.slice(0, 6);
}

function ensureStore(storeIdInput: string, meta?: { name?: string; ownerEmail?: string; ownerName?: string }): StoreRecord {
  const storeId = normalizeStoreId(storeIdInput);
  let store = stores.find((item) => item.id === storeId);
  if (!store) {
    const fallbackName = storeId.replace(/^store-/, "").replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) || "Store";
    store = {
      id: storeId,
      name: meta?.name?.trim() || fallbackName,
      slug: storeId.replace(/^store-/, ""),
      ownerEmail: meta?.ownerEmail?.trim() || "owner@yokamart.com",
      ownerName: meta?.ownerName?.trim() || "Store owner",
      plan: "starter",
      isPlatformMain: storeId === FLAGSHIP_STORE_ID,
      category: "Everything",
      createdAt: Date.now(),
      seeded: false,
    };
    stores.push(store);
  } else if (!store.seeded) {
    if (meta?.name?.trim()) store.name = meta.name.trim();
    if (meta?.ownerEmail?.trim()) store.ownerEmail = meta.ownerEmail.trim();
    if (meta?.ownerName?.trim()) store.ownerName = meta.ownerName.trim();
  }
  return store;
}

function timeAgo(timestamp: number, now = Date.now()): string {
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/* --------------------------------- seeding --------------------------------- */

function pushSeedEvent(event: StoredEvent): void {
  memoryEvents.push(event);
}

function seedDemoData(): void {
  const now = Date.now();
  const todayStart = startOfLocalDay(now);
  const elapsedToday = Math.max(5 * MINUTE_MS, now - todayStart);

  for (const store of stores) {
    const profile = SEED_PROFILES[store.id];
    if (!profile) continue;
    const rng = mulberry32(hashString(store.id));
    const products = catalogFor(store.id);
    const pickProduct = () => products[Math.min(products.length - 1, Math.floor(Math.pow(rng(), 1.6) * products.length))];
    const pickSource = () => {
      const roll = rng();
      if (roll < 0.38) return "direct";
      if (roll < 0.64) return "instagram.com";
      if (roll < 0.86) return "google.com";
      return "referral:partner-site";
    };

    const productViewRate = 0.62;
    const cartRate = 0.16;
    const checkoutRate = 0.078;

    for (let index = 0; index < profile.sessions; index += 1) {
      const sessionId = `seed_${store.id}_${index}`;
      const referrer = pickSource();
      const base = profile.dormant
        ? now - (34 + rng() * 20) * DAY_MS
        : now - 5 * MINUTE_MS - rng() * (30 * DAY_MS - 5 * MINUTE_MS);
      const landingProduct = pickProduct();
      const landingPath = rng() < 0.35 ? "/" : rng() < 0.62 ? "/shop" : `/product/${landingProduct.slug}`;
      pushSeedEvent({ storeId: store.id, sessionId, eventType: "PAGE_VIEW", path: landingPath, referrer, timestamp: base });

      const roll = rng();
      if (roll < productViewRate) {
        const product = pickProduct();
        pushSeedEvent({
          storeId: store.id,
          sessionId,
          eventType: "PRODUCT_VIEW",
          path: `/product/${product.slug}`,
          productId: product.id,
          productName: product.name,
          cartValue: 0,
          referrer,
          timestamp: base + 15 * 1000,
        });
        if (roll < cartRate) {
          const second = rng() < 0.3 ? pickProduct() : null;
          const cartValue = product.price + (second && second.id !== product.id ? second.price : 0);
          pushSeedEvent({
            storeId: store.id,
            sessionId,
            eventType: "ADD_TO_CART",
            path: "/cart",
            productId: product.id,
            productName: product.name,
            cartValue,
            referrer,
            timestamp: base + 60 * 1000,
          });
          if (roll < checkoutRate) {
            pushSeedEvent({
              storeId: store.id,
              sessionId,
              eventType: "BEGIN_CHECKOUT",
              path: "/checkout",
              productId: product.id,
              productName: product.name,
              cartValue: round2(cartValue * 1.08),
              referrer,
              timestamp: base + 120 * 1000,
            });
          }
        }
      }
    }

    // Explicit in-progress abandonments for the 30-minute window.
    for (let index = 0; index < profile.abandoned; index += 1) {
      const sessionId = `seed_abandon_${store.id}_${index}`;
      const referrer = pickSource();
      const product = pickProduct();
      const end = now - (6 + rng() * 21) * MINUTE_MS;
      const cartValue = product.price;
      pushSeedEvent({
        storeId: store.id,
        sessionId,
        eventType: "PAGE_VIEW",
        path: "/shop",
        referrer,
        timestamp: end - 110 * 1000,
      });
      pushSeedEvent({
        storeId: store.id,
        sessionId,
        eventType: "PRODUCT_VIEW",
        path: `/product/${product.slug}`,
        productId: product.id,
        productName: product.name,
        cartValue: 0,
        referrer,
        timestamp: end - 80 * 1000,
      });
      pushSeedEvent({
        storeId: store.id,
        sessionId,
        eventType: "ADD_TO_CART",
        path: "/cart",
        productId: product.id,
        productName: product.name,
        cartValue,
        referrer,
        timestamp: end - 55 * 1000,
      });
      pushSeedEvent({
        storeId: store.id,
        sessionId,
        eventType: "BEGIN_CHECKOUT",
        path: "/checkout",
        productId: product.id,
        productName: product.name,
        cartValue: round2(cartValue * 1.08),
        referrer,
        timestamp: end,
      });
    }

    // Orders spread across today, 7 days and 30 days.
    const plans: { count: number; today?: boolean; minDays?: number; maxDays?: number }[] = profile.dormant
      ? [{ count: profile.oldOrders ?? 7, minDays: 34, maxDays: 55 }]
      : [
          { count: profile.todayOrders, today: true },
          { count: Math.max(0, profile.weekOrders - profile.todayOrders), minDays: 1.02, maxDays: 6.9 },
          { count: Math.max(0, profile.monthOrders - profile.weekOrders), minDays: 7.05, maxDays: 29.5 },
        ];

    let orderCounter = 0;
    for (const plan of plans) {
      for (let index = 0; index < plan.count; index += 1) {
        const itemCount = 1 + Math.floor(rng() * 2.4);
        const items: OrderItemRecord[] = [];
        for (let itemIndex = 0; itemIndex < itemCount; itemIndex += 1) {
          const product = pickProduct();
          const existing = items.find((item) => item.productId === product.id);
          const quantity = rng() < 0.72 ? 1 : 2;
          if (existing) {
            existing.quantity += quantity;
          } else {
            items.push({ productId: product.id, name: product.name, quantity, unitPrice: product.price });
          }
        }
        const totalAmount = round2(items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0));
        const customer = CUSTOMERS[Math.floor(rng() * CUSTOMERS.length)];
        const status: OrderStatus = rng() < 0.93 ? "PAID" : "PENDING";
        let createdAt: number;
        if (plan.today) {
          createdAt = todayStart + Math.max(1000, elapsedToday * (0.06 + rng() * 0.84));
          if (createdAt > now - 60 * 1000) createdAt = Math.max(todayStart + 1000, now - 60 * 1000);
        } else {
          createdAt = now - ((plan.minDays ?? 1) + rng() * ((plan.maxDays ?? 30) - (plan.minDays ?? 1))) * DAY_MS;
        }
        const number = (ORDER_BASE[store.id] ?? 50000) + orderCounter;
        orderCounter += 1;
        orders.push({
          id: `ord_${store.id}_${number}`,
          storeId: store.id,
          orderNumber: `${ORDER_PREFIX[store.id] ?? "YM"}-${number}`,
          totalAmount,
          status,
          customerName: customer.name,
          customerEmail: customer.email,
          items,
          sessionId: `seed_order_${store.id}_${number}`,
          createdAt,
        });
      }
    }
  }

  // Seed a couple of recent sale alerts per active store (dashboard feed only; not re-notified on first poll).
  const alertsNow = Date.now();
  for (const store of stores) {
    const recentPaid = orders
      .filter((order) => order.storeId === store.id && order.status === "PAID")
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 2);
    for (const order of recentPaid) {
      if (alertsNow - order.createdAt > 14 * DAY_MS) continue;
      saleAlerts.push({
        id: `alert_seed_${order.id}`,
        storeId: store.id,
        orderId: order.id,
        orderNumber: order.orderNumber,
        title: `New sale · ${usd(order.totalAmount)}`,
        message: `${order.customerName} paid for order #${order.orderNumber}.`,
        amount: order.totalAmount,
        customer: order.customerName,
        createdAt: order.createdAt,
      });
    }
  }
}

seedDemoData();

/* --------------------------------- metrics --------------------------------- */

function eventsForStore(storeId: string): StoredEvent[] {
  return memoryEvents.filter((event) => event.storeId === storeId);
}

function ordersForStore(storeId: string): OrderRecord[] {
  return orders.filter((order) => order.storeId === storeId);
}

function computePeriod(storeId: string, startMs: number, now: number): PeriodMetrics {
  const paidOrders = ordersForStore(storeId).filter(
    (order) => order.status === "PAID" && order.createdAt >= startMs && order.createdAt <= now,
  );
  const grossSales = round2(paidOrders.reduce((sum, order) => sum + order.totalAmount, 0));
  const totalOrders = paidOrders.length;
  const sessions = new Set<string>();
  for (const event of memoryEvents) {
    if (event.storeId === storeId && event.timestamp >= startMs && event.timestamp <= now) {
      sessions.add(event.sessionId);
    }
  }
  const uniqueSessions = sessions.size;
  return {
    grossSales,
    netRevenue: round2(grossSales * 0.94),
    totalOrders,
    averageOrderValue: totalOrders > 0 ? round2(grossSales / totalOrders) : 0,
    conversionRate: uniqueSessions > 0 ? round2((totalOrders / uniqueSessions) * 100) : 0,
    uniqueSessions,
  };
}

function buildLive(storeId: string, now: number) {
  const sixtySecondsAgo = now - 60 * 1000;
  const bySession = new Map<string, StoredEvent[]>();
  for (const event of memoryEvents) {
    if (event.storeId !== storeId || event.timestamp < sixtySecondsAgo || event.timestamp > now) continue;
    const list = bySession.get(event.sessionId);
    if (list) list.push(event);
    else bySession.set(event.sessionId, [event]);
  }

  const activeSessions: LiveSession[] = [];
  for (const [sessionId, sessionEvents] of bySession) {
    sessionEvents.sort((a, b) => a.timestamp - b.timestamp);
    let currentPath = "/";
    let cartValue = 0;
    let productName: string | undefined;
    let referrer = "Direct";
    let lastCheckoutAt = 0;
    for (const event of sessionEvents) {
      if (event.path) currentPath = event.path;
      if (typeof event.cartValue === "number") cartValue = event.cartValue;
      if (event.productName) productName = event.productName;
      if (event.referrer) referrer = normalizeTrafficSource(event.referrer);
      if (event.eventType === "BEGIN_CHECKOUT") lastCheckoutAt = Math.max(lastCheckoutAt, event.timestamp);
    }
    const latest = sessionEvents[sessionEvents.length - 1];
    const lastPath = currentPath;
    if (lastPath.startsWith("/checkout") && cartValue === 0 && typeof latest.cartValue !== "number") {
      // Recover the cart value from the latest cart event in the last 30 minutes.
      const thirtyMinutesAgo = now - 30 * MINUTE_MS;
      for (let index = memoryEvents.length - 1; index >= 0; index -= 1) {
        const event = memoryEvents[index];
        if (event.storeId === storeId && event.sessionId === sessionId && event.timestamp >= thirtyMinutesAgo && typeof event.cartValue === "number") {
          cartValue = event.cartValue;
          break;
        }
      }
    }
    const inCheckout =
      cartValue > 0 &&
      (currentPath.startsWith("/checkout") || latest.eventType === "BEGIN_CHECKOUT" || (lastCheckoutAt > 0 && currentPath.startsWith("/checkout")));
    const status: LiveSessionStatus = inCheckout ? "IN_CHECKOUT" : cartValue > 0 ? "CART_ACTIVE" : "BROWSING";
    activeSessions.push({
      sessionId,
      currentPath,
      status,
      cartValue: round2(cartValue),
      lastSeenSecondsAgo: Math.max(0, Math.floor((now - latest.timestamp) / 1000)),
      referrer,
      productName,
      location: locationForSession(sessionId),
    });
  }
  activeSessions.sort((a, b) => a.lastSeenSecondsAgo - b.lastSeenSecondsAgo);

  const usersWithCarts = activeSessions.filter((session) => session.cartValue > 0).length;
  const usersInCheckout = activeSessions.filter((session) => session.status === "IN_CHECKOUT").length;
  const liveCartTotalValue = round2(activeSessions.reduce((sum, session) => sum + session.cartValue, 0));

  return {
    activeUsersOnline: activeSessions.length,
    usersWithCarts,
    usersInCheckout,
    liveCartTotalValue,
    activeSessions,
  };
}

function computeAbandoned(storeId: string, now: number, liveSessions: LiveSession[]) {
  const thirtyMinutesAgo = now - 30 * MINUTE_MS;
  const beginBySession = new Map<string, { timestamp: number; cartValue: number }>();
  const storeEvents = eventsForStore(storeId);
  for (const event of storeEvents) {
    if (event.eventType !== "BEGIN_CHECKOUT" || event.timestamp < thirtyMinutesAgo || event.timestamp > now) continue;
    const existing = beginBySession.get(event.sessionId);
    if (!existing || event.timestamp > existing.timestamp) {
      beginBySession.set(event.sessionId, { timestamp: event.timestamp, cartValue: event.cartValue ?? existing?.cartValue ?? 0 });
    }
  }
  const paidBySession = new Map<string, number>();
  const paidUnattributed: number[] = [];
  for (const order of ordersForStore(storeId)) {
    if (order.status !== "PAID" || order.createdAt < thirtyMinutesAgo) continue;
    if (order.sessionId) paidBySession.set(order.sessionId, Math.max(paidBySession.get(order.sessionId) ?? 0, order.createdAt));
    else paidUnattributed.push(order.createdAt);
  }
  const activeCheckoutSessions = new Set(
    liveSessions.filter((session) => session.status === "IN_CHECKOUT").map((session) => session.sessionId),
  );
  let count = 0;
  let value = 0;
  for (const [sessionId, begin] of beginBySession) {
    if (activeCheckoutSessions.has(sessionId)) continue;
    const paidAt = paidBySession.get(sessionId);
    if (paidAt !== undefined && paidAt >= begin.timestamp) continue;
    // Orders recorded by the demo checkout without a shared session id still close the most recent checkout.
    if (!paidBySession.has(sessionId) && paidUnattributed.some((paidTime) => Math.abs(paidTime - begin.timestamp) < 10 * MINUTE_MS)) continue;
    count += 1;
    value += begin.cartValue;
  }
  return { abandonedCheckouts: count, abandonedCheckoutValue: round2(value) };
}

function computeProducts(storeId: string, now: number) {
  const thirtyDaysAgo = now - 30 * DAY_MS;
  const catalog = catalogFor(storeId);
  const metrics = new Map<string, ProductMetric>();
  for (const product of catalog) {
    metrics.set(product.id, {
      productId: product.id,
      name: product.name,
      image: product.image,
      views: 0,
      sales: 0,
      revenue: 0,
    });
  }
  const ensureMetric = (productId: string | undefined, name: string | undefined): ProductMetric => {
    const key = productId || name || "unknown";
    let metric = metrics.get(key);
    if (!metric) {
      const catalogProduct = PRODUCTS.find((product) => product.id === productId || product.name === name);
      metric = { productId: key, name: name || catalogProduct?.name || "Product", image: catalogProduct?.image, views: 0, sales: 0, revenue: 0 };
      metrics.set(key, metric);
    }
    return metric;
  };

  for (const event of memoryEvents) {
    if (event.storeId !== storeId || event.eventType !== "PRODUCT_VIEW" || event.timestamp < thirtyDaysAgo) continue;
    ensureMetric(event.productId, event.productName).views += 1;
  }
  for (const order of ordersForStore(storeId)) {
    if (order.status !== "PAID" || order.createdAt < thirtyDaysAgo) continue;
    for (const item of order.items) {
      const metric = ensureMetric(item.productId, item.name);
      metric.sales += item.quantity;
      metric.revenue = round2(metric.revenue + item.quantity * item.unitPrice);
    }
  }

  const all = Array.from(metrics.values()).filter((metric) => metric.views > 0 || metric.sales > 0 || metric.revenue > 0);
  const topProducts = [...all].sort((a, b) => b.revenue - a.revenue || b.sales - a.sales || b.views - a.views).slice(0, 8);
  const mostViewedProducts = [...all].sort((a, b) => b.views - a.views || b.revenue - a.revenue).slice(0, 6);
  return { topProducts, mostViewedProducts };
}

function computeTrafficSources(storeId: string, now: number): TrafficSourceMetric[] {
  const thirtyDaysAgo = now - 30 * DAY_MS;
  const sourceBySession = new Map<string, string>();
  for (const event of memoryEvents) {
    if (event.storeId !== storeId || event.timestamp < thirtyDaysAgo || event.timestamp > now) continue;
    if (!sourceBySession.has(event.sessionId)) {
      sourceBySession.set(event.sessionId, normalizeTrafficSource(event.referrer));
    }
  }
  const counts = new Map<string, number>();
  for (const source of sourceBySession.values()) {
    counts.set(source, (counts.get(source) ?? 0) + 1);
  }
  const total = sourceBySession.size || 1;
  const orderedSources = ["Direct", "Instagram / Social", "Google Search", "Referral"];
  const rows: TrafficSourceMetric[] = orderedSources.map((source) => ({
    source,
    visitors: counts.get(source) ?? 0,
    share: round2(((counts.get(source) ?? 0) / total) * 100),
  }));
  for (const [source, count] of counts) {
    if (!orderedSources.includes(source)) rows.push({ source, visitors: count, share: round2((count / total) * 100) });
  }
  return rows.sort((a, b) => b.visitors - a.visitors);
}

function computeFunnel(storeId: string, now: number, paidOrders30d: number): FunnelStage[] {
  const thirtyDaysAgo = now - 30 * DAY_MS;
  const sessions = new Set<string>();
  const productSessions = new Set<string>();
  const cartSessions = new Set<string>();
  const checkoutSessions = new Set<string>();
  for (const event of memoryEvents) {
    if (event.storeId !== storeId || event.timestamp < thirtyDaysAgo || event.timestamp > now) continue;
    sessions.add(event.sessionId);
    if (event.eventType === "PRODUCT_VIEW") productSessions.add(event.sessionId);
    if (event.eventType === "ADD_TO_CART") cartSessions.add(event.sessionId);
    if (event.eventType === "BEGIN_CHECKOUT") checkoutSessions.add(event.sessionId);
  }
  const stages: { key: FunnelStage["key"]; label: string; value: number }[] = [
    { key: "sessions", label: "Store sessions", value: sessions.size },
    { key: "product_views", label: "Product views", value: productSessions.size },
    { key: "add_to_cart", label: "Added to cart", value: cartSessions.size },
    { key: "begin_checkout", label: "Checkout started", value: checkoutSessions.size },
    { key: "orders", label: "Paid orders", value: paidOrders30d },
  ];
  return stages.map((stage, index) => {
    const previous = index === 0 ? stage.value : stages[index - 1].value;
    return {
      ...stage,
      conversionFromPrevious: index === 0 ? 100 : previous > 0 ? round2((stage.value / previous) * 100) : 0,
    };
  });
}

function computeSalesTrend(storeId: string, now: number, days = 14): TrendPoint[] {
  const points: TrendPoint[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const dayStart = startOfLocalDay(now - offset * DAY_MS);
    const dayEnd = Math.min(now, dayStart + DAY_MS);
    const dayOrders = ordersForStore(storeId).filter(
      (order) => order.status === "PAID" && order.createdAt >= dayStart && order.createdAt < dayEnd,
    );
    const date = new Date(dayStart);
    points.push({
      date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
      label: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      revenue: round2(dayOrders.reduce((sum, order) => sum + order.totalAmount, 0)),
      orders: dayOrders.length,
    });
  }
  return points;
}

function getStoreAnalyticsInternal(storeIdInput: string, now: number): StoreAnalyticsResponse {
  const storeId = normalizeStoreId(storeIdInput);
  const store = ensureStore(storeId);
  const live = buildLive(storeId, now);
  const todayStart = startOfLocalDay(now);
  const today = computePeriod(storeId, todayStart, now);
  const last7Days = computePeriod(storeId, now - 7 * DAY_MS, now);
  const last30Days = computePeriod(storeId, now - 30 * DAY_MS, now);
  const abandoned = computeAbandoned(storeId, now, live.activeSessions);
  const { topProducts, mostViewedProducts } = computeProducts(storeId, now);
  const trafficSources = computeTrafficSources(storeId, now);
  const funnel = computeFunnel(storeId, now, last30Days.totalOrders);

  const recentOrders = ordersForStore(storeId)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 8)
    .map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      customer: order.customerName || "Guest customer",
      customerEmail: order.customerEmail,
      amount: order.totalAmount,
      status: order.status,
      createdAt: order.createdAt,
      timeAgo: timeAgo(order.createdAt, now),
    }));

  const recentAlerts = saleAlerts
    .filter((alert) => alert.storeId === storeId)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 6)
    .map((alert) => ({ ...alert, timeAgo: timeAgo(alert.createdAt, now) }));

  return {
    storeId: store.id,
    storeName: store.name,
    isPlatformMain: store.isPlatformMain,
    generatedAt: new Date(now).toISOString(),
    live,
    summary: {
      grossSales: today.grossSales,
      netRevenue: today.netRevenue,
      totalOrders: today.totalOrders,
      averageOrderValue: today.averageOrderValue,
      conversionRate: last30Days.conversionRate,
      abandonedCheckouts: abandoned.abandonedCheckouts,
      abandonedCheckoutValue: abandoned.abandonedCheckoutValue,
    },
    periods: { today, last7Days, last30Days },
    funnel,
    topProducts,
    mostViewedProducts,
    trafficSources,
    recentOrders,
    recentSaleAlerts: recentAlerts,
    salesTrend: computeSalesTrend(storeId, now),
  };
}

/* ------------------------------- repository -------------------------------- */

export const AnalyticsRepository = {
  /** Ensure a store record exists (called by dashboard queries with registry metadata in the demo). */
  async ensureStore(storeId: string, meta?: { name?: string; ownerEmail?: string; ownerName?: string }) {
    return ensureStore(storeId, meta);
  },

  async getStoreInfo(storeId: string) {
    const store = ensureStore(storeId);
    return {
      id: store.id,
      name: store.name,
      slug: store.slug,
      ownerEmail: store.ownerEmail,
      ownerName: store.ownerName,
      plan: store.plan,
      isPlatformMain: store.isPlatformMain,
      category: store.category,
    };
  },

  async ingestEvent(payload: TrackPayload) {
    const storeId = normalizeStoreId(payload.storeId);
    ensureStore(storeId);
    // TODO [DB CONNECT]: Replace with `await db.analyticsEvent.create({ data: { ...payload, storeId } })`
    memoryEvents.push({ ...payload, storeId, timestamp: Date.now() });
    // Prevent memory growth during pre-DB testing while keeping enough history for the 30-day windows.
    if (memoryEvents.length > MAX_EVENTS) memoryEvents.splice(0, memoryEvents.length - MAX_EVENTS);
    return { ok: true };
  },

  async recordOrder(input: {
    storeId: string;
    orderNumber: string;
    totalAmount: number;
    customerEmail: string;
    customerName?: string;
    status?: OrderStatus;
    items?: OrderItemRecord[];
    sessionId?: string;
    createdAt?: number;
  }): Promise<OrderRecord> {
    const storeId = normalizeStoreId(input.storeId);
    ensureStore(storeId);
    // Idempotent on order number (webhooks can retry).
    const existing = orders.find((order) => order.storeId === storeId && order.orderNumber === input.orderNumber);
    if (existing) return existing;
    // TODO [DB CONNECT]: `await db.order.upsert({ where: { orderNumber }, create: ..., update: ... })`
    const record: OrderRecord = {
      id: `ord_${storeId}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      storeId,
      orderNumber: input.orderNumber,
      totalAmount: round2(Number(input.totalAmount) || 0),
      status: input.status ?? "PAID",
      customerName: input.customerName?.trim() || "Guest customer",
      customerEmail: input.customerEmail?.trim() || "customer@example.com",
      items: Array.isArray(input.items) ? input.items : [],
      sessionId: input.sessionId,
      createdAt: input.createdAt ?? Date.now(),
    };
    orders.push(record);
    return record;
  },

  async pushSaleAlert(order: OrderRecord): Promise<SaleAlert> {
    // TODO [DB CONNECT]: persist to a SaleAlert / Notification table and fan out push/email.
    const existingAlert = saleAlerts.find((item) => item.orderId === order.id);
    if (existingAlert) return existingAlert;
    const alert: SaleAlert = {
      id: `alert_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      storeId: order.storeId,
      orderId: order.id,
      orderNumber: order.orderNumber,
      title: `New sale · ${usd(order.totalAmount)}`,
      message: `${order.customerName || "A customer"} paid for order #${order.orderNumber}.`,
      amount: order.totalAmount,
      customer: order.customerName || order.customerEmail,
      createdAt: Date.now(),
    };
    saleAlerts.unshift(alert);
    if (saleAlerts.length > 300) saleAlerts.length = 300;
    return alert;
  },

  async getStoreAnalytics(storeId: string): Promise<StoreAnalyticsResponse> {
    // TODO [DB CONNECT]: Replace with Prisma/SQL queries filtered by `storeId` (see schema.prisma).
    return getStoreAnalyticsInternal(storeId, Date.now());
  },

  async getPlatformOwnerAnalytics(mainStoreId: string): Promise<PlatformOwnerAnalytics> {
    // TODO [DB CONNECT]: Aggregate across `User`, `Store`, and `Order` tables.
    const now = Date.now();
    const mainId = normalizeStoreId(mainStoreId);
    const analyticsByStore = new Map<string, StoreAnalyticsResponse>();
    for (const store of stores) {
      analyticsByStore.set(store.id, getStoreAnalyticsInternal(store.id, now));
    }

    const rows: StoreLeaderboardRow[] = stores.map((store) => {
      const analytics = analyticsByStore.get(store.id)!;
      const last30 = analytics.periods.last30Days;
      const hasTraffic30d = memoryEvents.some((event) => event.storeId === store.id && event.timestamp >= now - 30 * DAY_MS);
      const status: "active" | "dormant" = last30.totalOrders > 0 || hasTraffic30d ? "active" : "dormant";
      return {
        storeId: store.id,
        storeName: store.name,
        slug: store.slug,
        ownerEmail: store.ownerEmail,
        ownerName: store.ownerName,
        plan: store.plan,
        isPlatformMain: store.isPlatformMain,
        status,
        revenue: last30.grossSales,
        orders: last30.totalOrders,
        onlineNow: analytics.live.activeUsersOnline,
        activeCarts: analytics.live.usersWithCarts,
        conversionRate: last30.conversionRate,
      };
    });

    const sellerStores = stores.filter((store) => !store.isPlatformMain);
    const platformCommission = round2(
      sellerStores.reduce((sum, store) => {
        if (store.plan !== "starter") return sum;
        const analytics = analyticsByStore.get(store.id)!;
        return sum + analytics.periods.last30Days.grossSales * PLATFORM_COMMISSION_RATE;
      }, 0),
    );
    const subscriptionRevenue = round2(
      sellerStores.reduce((sum, store) => sum + (store.plan === "pro" ? 15 : 4), 0),
    );
    const totalPlatformGMV = round2(rows.reduce((sum, row) => sum + row.revenue, 0));
    const activeStores = rows.filter((row) => row.status === "active").length;
    const extraStores = Math.max(0, stores.length - SEED_STORES.length);
    const totalUsers = BASE_REGISTERED_USERS + extraStores;
    const totalStoreOwners = stores.length;
    const totalActiveShoppersAcrossPlatform = Array.from(analyticsByStore.values()).reduce(
      (sum, analytics) => sum + analytics.live.activeUsersOnline,
      0,
    );
    const totalLiveCartValue = round2(
      Array.from(analyticsByStore.values()).reduce((sum, analytics) => sum + analytics.live.liveCartTotalValue, 0),
    );

    // Keep the flagship row first only when revenue ties; otherwise sort by 30-day revenue.
    rows.sort((a, b) => Number(b.isPlatformMain) - Number(a.isPlatformMain) || b.revenue - a.revenue);

    const flagshipAnalytics = analyticsByStore.get(FLAGSHIP_STORE_ID) ?? getStoreAnalyticsInternal(FLAGSHIP_STORE_ID, now);
    const flagshipTop = flagshipAnalytics.topProducts[0];

    return {
      generatedAt: new Date(now).toISOString(),
      totalUsers,
      totalCustomers: Math.max(0, totalUsers - totalStoreOwners),
      totalStoreOwners,
      storeOwnerConversionRate: totalUsers > 0 ? round2((totalStoreOwners / totalUsers) * 100) : 0,
      activeStores,
      dormantStores: rows.length - activeStores,
      totalPlatformGMV,
      platformCommission,
      subscriptionRevenue,
      totalPlatformRevenue: round2(platformCommission + subscriptionRevenue),
      commissionRate: PLATFORM_COMMISSION_RATE,
      totalActiveShoppersAcrossPlatform,
      totalLiveCartValue,
      flagshipStore: {
        storeId: flagshipAnalytics.storeId,
        storeName: flagshipAnalytics.storeName,
        onlineNow: flagshipAnalytics.live.activeUsersOnline,
        activeCarts: flagshipAnalytics.live.usersWithCarts,
        usersInCheckout: flagshipAnalytics.live.usersInCheckout,
        liveCartValue: flagshipAnalytics.live.liveCartTotalValue,
        grossSalesToday: flagshipAnalytics.summary.grossSales,
        grossSales30d: flagshipAnalytics.periods.last30Days.grossSales,
        netRevenue30d: flagshipAnalytics.periods.last30Days.netRevenue,
        orders30d: flagshipAnalytics.periods.last30Days.totalOrders,
        conversionRate30d: flagshipAnalytics.periods.last30Days.conversionRate,
        abandonedCheckouts: flagshipAnalytics.summary.abandonedCheckouts,
        topProduct: flagshipTop?.name ?? "No sales yet",
        topProductRevenue: flagshipTop?.revenue ?? 0,
      },
      storesLeaderboard: rows,
    };
  },
};
