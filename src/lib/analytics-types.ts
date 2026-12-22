/**
 * Shared analytics contracts used by the tracker, API routes, repository and dashboards.
 * Safe to import from both client and server components (no runtime dependencies).
 */

export type Role = "CUSTOMER" | "MERCHANT" | "SUPER_ADMIN";

export type EventType =
  | "HEARTBEAT"
  | "PAGE_VIEW"
  | "PRODUCT_VIEW"
  | "ADD_TO_CART"
  | "BEGIN_CHECKOUT";

/** Physical flagship account id in the demo registry → canonical analytics id. */
export const FLAGSHIP_STORE_ID = "store_main";
export const LEGACY_FLAGSHIP_STORE_IDS = ["store-yokamart", "yokamart", "store_main"];

/** Every store (flagship included) reports under one canonical id. */
export function normalizeStoreId(storeId?: string | null): string {
  const value = (storeId ?? "").trim();
  if (!value) return FLAGSHIP_STORE_ID;
  if (LEGACY_FLAGSHIP_STORE_IDS.includes(value)) return FLAGSHIP_STORE_ID;
  return value;
}

export interface TrackPayload {
  storeId: string;
  sessionId: string;
  eventType: EventType;
  path?: string;
  productId?: string;
  productName?: string;
  cartValue?: number;
  referrer?: string;
}

export type LiveSessionStatus = "BROWSING" | "CART_ACTIVE" | "IN_CHECKOUT";

export interface ShopperLocation {
  city: string;
  country: string;
  countryCode: string;
  lat: number;
  lng: number;
}

export interface LiveSession {
  sessionId: string;
  currentPath: string;
  status: LiveSessionStatus;
  cartValue: number;
  lastSeenSecondsAgo: number;
  referrer: string;
  productName?: string;
  location: ShopperLocation;
}

export interface PeriodMetrics {
  grossSales: number;
  netRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  conversionRate: number;
  uniqueSessions: number;
}

export interface ProductMetric {
  productId: string;
  name: string;
  image?: string;
  views: number;
  sales: number;
  revenue: number;
}

export interface TrafficSourceMetric {
  source: string;
  visitors: number;
  share: number;
}

export interface FunnelStage {
  key: "sessions" | "product_views" | "add_to_cart" | "begin_checkout" | "orders";
  label: string;
  value: number;
  conversionFromPrevious: number;
}

export interface OrderItemRecord {
  productId?: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export type OrderStatus = "PAID" | "PENDING" | "FAILED";

export interface OrderRecord {
  id: string;
  storeId: string;
  orderNumber: string;
  totalAmount: number;
  status: OrderStatus;
  customerName: string;
  customerEmail: string;
  items: OrderItemRecord[];
  sessionId?: string;
  createdAt: number;
  timeAgo?: string;
}

export interface SaleAlert {
  id: string;
  storeId: string;
  orderId: string;
  orderNumber: string;
  title: string;
  message: string;
  amount: number;
  customer: string;
  createdAt: number;
  timeAgo?: string;
}

export interface TrendPoint {
  date: string;
  label: string;
  revenue: number;
  orders: number;
}

export interface StoreAnalyticsResponse {
  storeId: string;
  storeName: string;
  isPlatformMain: boolean;
  generatedAt: string;
  live: {
    activeUsersOnline: number;
    usersWithCarts: number;
    usersInCheckout: number;
    liveCartTotalValue: number;
    activeSessions: LiveSession[];
  };
  summary: {
    /** Today's gross sales — the metric shown in the live overview card. */
    grossSales: number;
    netRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    conversionRate: number;
    abandonedCheckouts: number;
    abandonedCheckoutValue: number;
  };
  periods: {
    today: PeriodMetrics;
    last7Days: PeriodMetrics;
    last30Days: PeriodMetrics;
  };
  funnel: FunnelStage[];
  topProducts: ProductMetric[];
  mostViewedProducts: ProductMetric[];
  trafficSources: TrafficSourceMetric[];
  recentOrders: {
    id: string;
    orderNumber: string;
    customer: string;
    customerEmail: string;
    amount: number;
    status: OrderStatus;
    createdAt: number;
    timeAgo: string;
  }[];
  recentSaleAlerts: SaleAlert[];
  salesTrend: TrendPoint[];
}

export interface StoreLeaderboardRow {
  storeId: string;
  storeName: string;
  slug: string;
  ownerEmail: string;
  ownerName: string;
  plan: "starter" | "pro";
  isPlatformMain: boolean;
  status: "active" | "dormant";
  revenue: number;
  orders: number;
  onlineNow: number;
  activeCarts: number;
  conversionRate: number;
}

export interface PlatformFlagshipSnapshot {
  storeId: string;
  storeName: string;
  onlineNow: number;
  activeCarts: number;
  usersInCheckout: number;
  liveCartValue: number;
  grossSalesToday: number;
  grossSales30d: number;
  netRevenue30d: number;
  orders30d: number;
  conversionRate30d: number;
  abandonedCheckouts: number;
  topProduct: string;
  topProductRevenue: number;
}

export interface PlatformOwnerAnalytics {
  generatedAt: string;
  totalUsers: number;
  totalCustomers: number;
  totalStoreOwners: number;
  storeOwnerConversionRate: number;
  activeStores: number;
  dormantStores: number;
  totalPlatformGMV: number;
  platformCommission: number;
  subscriptionRevenue: number;
  totalPlatformRevenue: number;
  commissionRate: number;
  totalActiveShoppersAcrossPlatform: number;
  totalLiveCartValue: number;
  flagshipStore: PlatformFlagshipSnapshot;
  storesLeaderboard: StoreLeaderboardRow[];
}
