"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BellRing,
  ChartColumn,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Globe,
  Package,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import EnableSaleAlertsButton from "@/components/admin/EnableSaleAlertsButton";
import LiveShopperMap from "@/components/admin/LiveShopperMap";
import { AdminCard, SectionHeading } from "@/components/admin/ui";
import { useStore } from "@/components/providers/StoreProvider";
import {
  FLAGSHIP_STORE_ID,
  normalizeStoreId,
  type LiveSessionStatus,
  type OrderStatus,
  type PeriodMetrics,
  type PlatformOwnerAnalytics,
  type SaleAlert,
  type StoreAnalyticsResponse,
  type TrafficSourceMetric,
  type TrendPoint,
} from "@/lib/analytics-types";
import { useAuthSession } from "@/lib/auth";
import { cn, compactNumber, money } from "@/lib/format";
import { isSaleAlertsEnabled, showSaleAlertOnDevice } from "@/lib/sale-alerts-client";
import { useStoreRegistry } from "@/lib/stores";
import { useCurrency } from "@/lib/use-currency";

type AnalyticsTab = "live" | "sales" | "funnel" | "platform";
type PeriodKey = "today" | "last7Days" | "last30Days";

const POLL_MS = 5000;

const TABS: { id: AnalyticsTab; label: string; shortLabel: string; icon: typeof Activity; platformOnly?: boolean }[] = [
  { id: "live", label: "Live View", shortLabel: "Live", icon: Activity },
  { id: "sales", label: "Sales & Products", shortLabel: "Sales", icon: ChartColumn },
  { id: "funnel", label: "Cart & Checkout Funnel", shortLabel: "Funnel", icon: ShoppingCart },
  { id: "platform", label: "Platform Overview (All Stores)", shortLabel: "Platform", icon: Globe, platformOnly: true },
];

const PERIOD_LABELS: Record<PeriodKey, string> = {
  today: "Today",
  last7Days: "7 days",
  last30Days: "30 days",
};

const PERIOD_ORDER: PeriodKey[] = ["today", "last7Days", "last30Days"];

const SESSION_STATUS_LABEL: Record<LiveSessionStatus, string> = {
  BROWSING: "Browsing",
  CART_ACTIVE: "Cart active",
  IN_CHECKOUT: "In checkout",
};

const SESSION_STATUS_STYLE: Record<LiveSessionStatus, string> = {
  BROWSING: "bg-sky text-blue-700",
  CART_ACTIVE: "bg-mint text-emerald-700",
  IN_CHECKOUT: "bg-lilac text-brand-deep",
};

const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  PAID: "bg-mint text-emerald-700",
  PENDING: "bg-butter/70 text-[#7a5b08]",
  FAILED: "bg-rose text-rose-600",
};

const SOURCE_COLOR: Record<string, string> = {
  Direct: "bg-[var(--ui-brand)]",
  "Instagram / Social": "bg-[#d9468f]",
  "Google Search": "bg-[#3b82f6]",
  Referral: "bg-[#f59e0b]",
};

interface AnalyticsPayload {
  storeData: StoreAnalyticsResponse;
  platformData: PlatformOwnerAnalytics | null;
}

function useLiveAnalytics({
  storeId,
  role,
  storeName,
  ownerEmail,
  ownerName,
}: {
  storeId: string;
  role: "MERCHANT" | "SUPER_ADMIN";
  storeName?: string;
  ownerEmail?: string;
  ownerName?: string;
}) {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const requestIdRef = useRef(0);
  const lastKeyRef = useRef("");

  const load = useCallback(
    async (silent: boolean) => {
      const requestId = ++requestIdRef.current;
      if (silent) setRefreshing(true);
      try {
        const params = new URLSearchParams({ storeId, role });
        if (storeName) params.set("storeName", storeName);
        if (ownerEmail) params.set("ownerEmail", ownerEmail);
        if (ownerName) params.set("ownerName", ownerName);
        const response = await fetch(`/api/analytics?${params.toString()}`, { cache: "no-store" });
        if (!response.ok) throw new Error(`Analytics API returned ${response.status}`);
        const json = (await response.json()) as AnalyticsPayload;
        if (requestId !== requestIdRef.current) return;
        setData(json);
        setError(null);
        setUpdatedAt(Date.now());
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setError(err instanceof Error ? err.message : "Unable to load analytics");
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [storeId, role, storeName, ownerEmail, ownerName],
  );

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    const key = `${storeId}|${role}`;
    if (lastKeyRef.current !== key) {
      lastKeyRef.current = key;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clear the previous store snapshot when switching store/role
      setData(null);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset loading when switching store/role
      setLoading(true);
    }
    const poll = async () => {
      if (cancelled) return;
      await load(true);
      if (!cancelled) timer = window.setTimeout(poll, POLL_MS);
    };
    void poll();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [load, storeId, role]);

  return { data, loading, refreshing, error, updatedAt, refresh: () => load(true) };
}

export default function AnalyticsView() {
  useCurrency();
  const { pushToast } = useStore();
  const session = useAuthSession();
  const registry = useStoreRegistry();
  const activeAccount = registry.accounts.find((account) => account.id === registry.activeId) ?? registry.accounts[0] ?? null;
  const isSuperAdmin = Boolean(
    (session?.role === "owner" && (session.storeAccountId === "store-yokamart" || !session.storeAccountId)) ||
      activeAccount?.role === "owner",
  );
  const storeId = normalizeStoreId(activeAccount?.id ?? "store-yokamart");
  const role: "MERCHANT" | "SUPER_ADMIN" = isSuperAdmin ? "SUPER_ADMIN" : "MERCHANT";
  const { data, loading, refreshing, error, updatedAt, refresh } = useLiveAnalytics({
    storeId,
    role,
    storeName: activeAccount?.store.name,
    ownerEmail: activeAccount?.owner.email,
    ownerName: activeAccount?.owner.fullName,
  });

  const [activeTab, setActiveTab] = useState<AnalyticsTab>("live");
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Deep links from the sidebar analytics sub-menu or notifications: /admin/analytics?tab=sales
  useEffect(() => {
    const sync = () => {
      const requested = new URLSearchParams(window.location.search).get("tab");
      const next: AnalyticsTab =
        requested === "sales" || requested === "funnel" || requested === "platform" ? requested : "live";
      setActiveTab(next);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const selectTab = (tab: AnalyticsTab) => {
    if (tab === "platform" && !isSuperAdmin) return;
    setActiveTab(tab);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState(null, "", url.pathname + url.search);
      window.dispatchEvent(new Event("popstate"));
    } catch {
      // Tab still switches when history is unavailable.
    }
  };

  const storeData = data?.storeData ?? null;
  const platformData = isSuperAdmin ? data?.platformData ?? null : null;
  const visibleTab: AnalyticsTab = activeTab === "platform" && !isSuperAdmin ? "live" : activeTab;

  // Instant sale alerts: new paid-order alerts arriving through the 5s poll trigger toast + device notification.
  const seenAlertIdsRef = useRef<Set<string>>(new Set());
  const initialisedStoresRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!storeData) return;
    const alerts = storeData.recentSaleAlerts;
    if (!initialisedStoresRef.current.has(storeData.storeId)) {
      initialisedStoresRef.current.add(storeData.storeId);
      alerts.forEach((alert) => seenAlertIdsRef.current.add(alert.id));
      return;
    }
    const fresh = alerts.filter((alert) => !seenAlertIdsRef.current.has(alert.id));
    if (fresh.length === 0) return;
    fresh.forEach((alert) => seenAlertIdsRef.current.add(alert.id));
    if (!isSaleAlertsEnabled(storeData.storeId)) return;
    fresh
      .sort((a, b) => b.createdAt - a.createdAt)
      .forEach((alert) => {
        pushToast(alert.title, `${alert.message} · ${money(alert.amount)}`, "success");
        void showSaleAlertOnDevice({
          id: alert.id,
          title: alert.title,
          message: `${alert.message} · ${money(alert.amount)}`,
          orderNumber: alert.orderNumber,
          amount: alert.amount,
        });
      });
  }, [storeData, pushToast]);

  const updatedLabel = useMemo(() => {
    if (!updatedAt) return "connecting…";
    const seconds = Math.max(0, Math.floor((nowTick - updatedAt) / 1000));
    if (seconds < 2) return "just now";
    return `${seconds}s ago`;
  }, [nowTick, updatedAt]);

  const exportReport = () => {
    if (!storeData) return;
    const rows: string[][] = [
      ["YokaMart Analytics Export", storeData.storeName, storeData.storeId, new Date().toISOString()],
      [],
      ["Metric", "Today", "7 days", "30 days"],
      ["Gross sales", String(storeData.periods.today.grossSales), String(storeData.periods.last7Days.grossSales), String(storeData.periods.last30Days.grossSales)],
      ["Net revenue", String(storeData.periods.today.netRevenue), String(storeData.periods.last7Days.netRevenue), String(storeData.periods.last30Days.netRevenue)],
      ["Paid orders", String(storeData.periods.today.totalOrders), String(storeData.periods.last7Days.totalOrders), String(storeData.periods.last30Days.totalOrders)],
      ["Average order value", String(storeData.periods.today.averageOrderValue), String(storeData.periods.last7Days.averageOrderValue), String(storeData.periods.last30Days.averageOrderValue)],
      ["Conversion rate %", String(storeData.periods.today.conversionRate), String(storeData.periods.last7Days.conversionRate), String(storeData.periods.last30Days.conversionRate)],
      ["Unique sessions", String(storeData.periods.today.uniqueSessions), String(storeData.periods.last7Days.uniqueSessions), String(storeData.periods.last30Days.uniqueSessions)],
      [],
      ["Live active users", String(storeData.live.activeUsersOnline)],
      ["Active carts", String(storeData.live.usersWithCarts)],
      ["Live cart value", String(storeData.live.liveCartTotalValue)],
      ["In checkout now", String(storeData.live.usersInCheckout)],
      ["Abandoned checkouts (30 min)", String(storeData.summary.abandonedCheckouts)],
      [],
      ["Product", "Views", "Sales", "Revenue"],
      ...storeData.topProducts.map((product) => [product.name, String(product.views), String(product.sales), String(product.revenue)]),
      [],
      ["Traffic source", "Visitors", "Share %"],
      ...storeData.trafficSources.map((source) => [source.source, String(source.visitors), String(source.share)]),
    ];
    if (platformData) {
      rows.push([], ["Platform GMV (30d)", String(platformData.totalPlatformGMV)], ["Platform revenue", String(platformData.totalPlatformRevenue)], ["Store owners", `${platformData.totalStoreOwners} of ${platformData.totalUsers} users`], ["Active stores", String(platformData.activeStores)], ["Dormant stores", String(platformData.dormantStores)]);
    }
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `yokamart-analytics-${storeData.storeId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    pushToast("Analytics report exported", `${storeData.storeName} analytics CSV downloaded.`, "success");
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <span className="eyebrow-pill">
            <Activity className="h-3 w-3" /> Live analytics
          </span>
          <h1 className="mt-2 flex flex-wrap items-center gap-2 text-[28px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">
            Analytics
            {storeData ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-extrabold tracking-[0.02em] text-ink-soft">
                <Store className="h-3 w-3 text-brand" />
                {storeData.storeName}
                {storeData.isPlatformMain ? <span className="rounded-full bg-lilac px-1.5 py-0.5 text-[8px] text-brand-deep uppercase">Main</span> : null}
              </span>
            ) : null}
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] font-medium text-muted">
            Real-time shoppers, live cart value, checkout funnel, product demand and traffic &mdash; refreshed every 5 seconds
            {isSuperAdmin ? ", with platform-wide merchant health for every store." : "."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-[42px] items-center gap-2 rounded-2xl border border-brand/15 bg-mint px-3.5 text-[11px] font-extrabold text-emerald-800">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            {storeData ? `${storeData.live.activeUsersOnline} Online Now` : "Connecting…"}
          </span>
          <EnableSaleAlertsButton storeId={storeId} />
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex h-[42px] items-center justify-center gap-2 rounded-2xl border border-line bg-white px-3.5 text-[11.5px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand"
            aria-label="Refresh analytics now"
          >
            <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={exportReport}
            disabled={!storeData}
            className="inline-flex h-[42px] items-center justify-center gap-2 rounded-2xl border border-line bg-white px-3.5 text-[11.5px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      {loading && !storeData ? (
        <LoadingState />
      ) : error && !storeData ? (
        <ErrorState message={error} onRetry={() => void refresh()} />
      ) : storeData ? (
        <>
          {/* Sub-navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav
              className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-[20px] border border-line bg-white p-1.5"
              aria-label="Analytics sections"
            >
              {TABS.filter((tab) => !tab.platformOnly || isSuperAdmin).map((tab) => {
                const Icon = tab.icon;
                const active = visibleTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => selectTab(tab.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-2 rounded-[14px] px-3.5 py-2.5 text-[11.5px] font-extrabold whitespace-nowrap transition-colors duration-200",
                      active ? "gradient-brand text-white" : "text-ink-soft hover:bg-paper hover:text-ink",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="sm:hidden">{tab.shortLabel}</span>
                    {tab.id === "live" && active ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                  </button>
                );
              })}
            </nav>
            <p className="flex items-center gap-1.5 text-[10px] font-semibold text-muted">
              <span className={cn("h-1.5 w-1.5 rounded-full", error ? "bg-amber-400" : "bg-emerald-500")} />
              {error ? `Live updates paused (${error}) — showing last snapshot` : `Auto-refresh every 5s · updated ${updatedLabel}`}
            </p>
          </div>

          {visibleTab === "live" ? <LiveTab data={storeData} onOpenFunnel={() => selectTab("funnel")} /> : null}
          {visibleTab === "sales" ? <SalesTab data={storeData} /> : null}
          {visibleTab === "funnel" ? <FunnelTab data={storeData} /> : null}
          {visibleTab === "platform" && platformData ? <PlatformTab storeData={storeData} platform={platformData} /> : null}
          {visibleTab === "platform" && !platformData ? (
            <AdminCard>
              <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
                  <Globe className="h-5 w-5" />
                </span>
                <p className="mt-3 text-[13px] font-extrabold text-ink">Platform overview is available to the main administrator</p>
                <p className="mt-1 max-w-sm text-[11px] leading-relaxed font-medium text-muted">
                  Sign in with the main owner account to see platform-wide GMV, store health and live shoppers across every store.
                </p>
              </div>
            </AdminCard>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

/* ------------------------------- shared UI ------------------------------- */

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  tone = "light",
  live = false,
  badge,
}: {
  icon: typeof Activity;
  label: string;
  value: string | number;
  sub?: string;
  tone?: "light" | "accent" | "dark";
  live?: boolean;
  badge?: string;
}) {
  const dark = tone !== "light";
  return (
    <div
      data-kpi-card="true"
      className={cn(
        "relative min-w-0 overflow-hidden rounded-[24px] border p-5",
        tone === "accent"
          ? "gradient-brand border-transparent text-white"
          : tone === "dark"
            ? "border-white/10 bg-[var(--ui-night)] text-white"
            : "border-line bg-white text-ink",
      )}
    >
      {dark ? <div className="pointer-events-none absolute -top-10 -right-8 h-28 w-28 rounded-full border border-white/15" /> : null}
      <div className="relative flex items-start justify-between gap-3">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl", dark ? "bg-white/15 text-white" : "bg-lilac text-brand-deep")}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
        {live ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[9px] font-extrabold tracking-[0.1em] text-white uppercase">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
            </span>
            Live
          </span>
        ) : badge ? (
          <span className="shrink-0 rounded-full bg-paper px-2.5 py-1 text-[9.5px] font-extrabold text-muted">{badge}</span>
        ) : null}
      </div>
      <p className={cn("relative mt-4 text-[11px] font-bold break-words", dark ? "text-white/70" : "text-muted")}>{label}</p>
      <p
        data-kpi-value="true"
        className={cn(
          "relative mt-0.5 min-w-0 max-w-full text-[clamp(19px,1.65vw,26px)] leading-[1.12] font-extrabold tracking-[-0.04em] break-words [overflow-wrap:anywhere] tabular-nums",
          dark ? "text-white" : "text-ink",
        )}
      >
        {value}
      </p>
      {sub ? <p className={cn("relative mt-1 text-[10.5px] leading-relaxed font-semibold break-words", dark ? "text-white/65" : "text-muted")}>{sub}</p> : null}
    </div>
  );
}

function Pill({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-extrabold tracking-[0.04em] uppercase", className)}>{children}</span>;
}

function LoadingState() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="animate-pulse rounded-[24px] border border-line bg-white p-5">
            <div className="h-10 w-10 rounded-2xl bg-paper" />
            <div className="mt-4 h-3 w-24 rounded-full bg-paper" />
            <div className="mt-2 h-8 w-32 rounded-full bg-paper" />
            <div className="mt-2 h-2.5 w-40 rounded-full bg-paper" />
          </div>
        ))}
      </div>
      <div className="flex flex-col items-center justify-center rounded-[26px] border border-line bg-white px-4 py-14 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
          <Activity className="h-5 w-5 animate-pulse" />
        </span>
        <p className="mt-3 text-[13px] font-extrabold text-ink">Connecting to live store analytics…</p>
        <p className="mt-1 text-[11px] font-medium text-muted">Loading sessions, carts, orders and traffic sources.</p>
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[26px] border border-line bg-white px-4 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose text-rose-600">
        <Zap className="h-5 w-5" />
      </span>
      <p className="mt-3 text-[13px] font-extrabold text-ink">Live analytics could not connect</p>
      <p className="mt-1 max-w-md text-[11px] leading-relaxed font-medium text-muted">
        {message}. Make sure the production server is running on localhost:3000 and try again.
      </p>
      <button type="button" onClick={onRetry} className="btn-solid mt-4 inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-[11.5px] font-extrabold text-white">
        <RefreshCw className="h-4 w-4" /> Retry
      </button>
    </div>
  );
}

function SaleAlertsCard({ alerts }: { alerts: SaleAlert[] }) {
  return (
    <AdminCard>
      <SectionHeading
        title="Recent sale alerts"
        subtitle="Instant order notifications for this store"
        action={
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
            <BellRing className="h-4 w-4" />
          </span>
        }
      />
      {alerts.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-paper/60 px-3.5 py-4 text-[11px] leading-relaxed font-medium text-muted">
          No sale alerts yet. Paid orders appear here instantly &mdash; enable sale alerts above to get them on your laptop or phone.
        </p>
      ) : (
        <div className="mt-4 space-y-2.5">
          {alerts.slice(0, 4).map((alert) => (
            <div key={alert.id} className="flex items-start gap-3 rounded-[18px] border border-line bg-paper/40 px-3.5 py-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-mint text-emerald-700">
                <ShoppingBag className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11.5px] font-extrabold text-ink">{alert.title}</p>
                <p className="mt-0.5 line-clamp-2 text-[10px] leading-relaxed font-medium text-muted">{alert.message}</p>
              </div>
              <span className="shrink-0 text-[9.5px] font-bold text-muted">{alert.timeAgo ?? "just now"}</span>
            </div>
          ))}
        </div>
      )}
    </AdminCard>
  );
}

function RecentOrdersTable({ orders, compact = false }: { orders: StoreAnalyticsResponse["recentOrders"]; compact?: boolean }) {
  if (orders.length === 0) {
    return <p className="px-5 py-8 text-center text-[11.5px] font-medium text-muted md:px-6">No orders yet for this store.</p>;
  }
  return (
    <div className="divide-y divide-line">
      {orders.slice(0, compact ? 5 : 8).map((order) => (
        <div key={order.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 transition-colors hover:bg-paper/50 md:px-6">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lilac text-brand-deep">
            <Package className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-extrabold text-ink">
              #{order.orderNumber} <span className="font-semibold text-ink-soft">· {order.customer}</span>
            </p>
            <p className="mt-0.5 truncate text-[10px] font-medium text-muted">
              {order.customerEmail} &middot; {order.timeAgo}
            </p>
          </div>
          <Pill className={ORDER_STATUS_STYLE[order.status]}>{order.status}</Pill>
          <span className="min-w-[86px] max-w-[48%] shrink-0 text-right text-[12px] font-extrabold break-words tabular-nums text-ink">{money(order.amount)}</span>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------- LIVE ---------------------------------- */

function LiveTab({ data, onOpenFunnel }: { data: StoreAnalyticsResponse; onOpenFunnel: () => void }) {
  const { live, summary } = data;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Activity}
          label="Active Users Online"
          value={live.activeUsersOnline}
          sub={`${live.activeSessions.length} live ${live.activeSessions.length === 1 ? "session" : "sessions"} · active in last 60s`}
          tone="accent"
          live
        />
        <KpiCard
          icon={ShoppingBag}
          label="Active Carts"
          value={live.usersWithCarts}
          sub={`${money(live.liveCartTotalValue)} live cart value right now`}
          badge="Live"
        />
        <KpiCard
          icon={Wallet}
          label="In Checkout Now"
          value={live.usersInCheckout}
          sub="Shoppers on checkout / payment"
          badge="Live"
        />
        <KpiCard
          icon={TrendingUp}
          label="Gross Sales (Today)"
          value={money(summary.grossSales)}
          sub={`${summary.totalOrders} paid ${summary.totalOrders === 1 ? "order" : "orders"} · AOV ${money(summary.averageOrderValue)}`}
          badge="Today"
        />
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-12">
        <AdminCard className="min-w-0 p-0 md:p-0 xl:col-span-8">
          <div className="p-5 md:p-6">
            <SectionHeading
              title="Live shopper sessions"
              subtitle="Every visitor active within the last 60 seconds — heartbeat every 30s"
              action={
                <span className="inline-flex items-center gap-2 rounded-full border border-line bg-paper/50 px-3 py-1.5 text-[10px] font-extrabold text-ink-soft">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-70" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  </span>
                  Live feed
                </span>
              }
            />
          </div>
          {live.activeSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center border-t border-line px-5 py-12 text-center md:px-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
                <Eye className="h-5 w-5" />
              </span>
              <p className="mt-3 text-[12.5px] font-extrabold text-ink">No active shoppers in the last 60 seconds</p>
              <p className="mt-1 max-w-sm text-[10.5px] leading-relaxed font-medium text-muted">
                Open the storefront in another tab and browse, add to cart or start checkout &mdash; live sessions appear here within
                seconds and stay while the tab is open.
              </p>
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[10.5px] font-extrabold text-ink transition-colors duration-200 hover:border-brand/30 hover:text-brand"
              >
                Open storefront <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-line border-t border-line">
              {live.activeSessions.map((session) => (
                <div key={session.sessionId} className="flex flex-wrap items-center gap-3 px-5 py-3.5 transition-colors hover:bg-paper/50 md:px-6">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
                    {session.status === "IN_CHECKOUT" ? <Wallet className="h-4 w-4" /> : session.status === "CART_ACTIVE" ? <ShoppingBag className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[9.5px] font-bold text-muted">#{session.sessionId.slice(0, 8)}</span>
                      <span className="text-[12px] font-extrabold break-words text-ink">Viewing {session.currentPath}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] leading-relaxed font-medium break-words text-muted">
                      {session.productName ? `${session.productName} · ` : ""}
                      {session.location.city}, {session.location.country} &middot; {session.referrer} &middot;{" "}
                      {session.lastSeenSecondsAgo <= 1 ? "active just now" : `active ${session.lastSeenSecondsAgo}s ago`}
                    </p>
                  </div>
                  <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                    {session.cartValue > 0 ? (
                      <span className="rounded-full bg-paper px-2.5 py-1 text-[10.5px] font-extrabold break-words text-ink">{money(session.cartValue)}</span>
                    ) : null}
                    <Pill className={SESSION_STATUS_STYLE[session.status]}>{SESSION_STATUS_LABEL[session.status]}</Pill>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="border-t border-line px-5 py-5 md:px-6">
            <LiveShopperMap sessions={live.activeSessions} />
          </div>
        </AdminCard>

        <div className="min-w-0 space-y-5 xl:col-span-4">
          <AdminCard>
            <SectionHeading
              title="Live funnel snapshot"
              subtitle="What shoppers are doing right now"
              action={
                <button
                  type="button"
                  onClick={onOpenFunnel}
                  className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-brand transition-colors duration-200 hover:text-brand-deep"
                >
                  Details <ChevronRight className="h-3.5 w-3.5" />
                </button>
              }
            />
            <div className="mt-4 space-y-2.5">
              {[
                { icon: ShoppingBag, label: "Active carts", value: live.usersWithCarts, sub: `${money(live.liveCartTotalValue)} live cart value`, tone: "bg-mint text-emerald-700" },
                { icon: Wallet, label: "In checkout now", value: live.usersInCheckout, sub: "Shoppers on checkout / payment", tone: "bg-lilac text-brand-deep" },
                { icon: Clock, label: "Abandoned checkouts", value: summary.abandonedCheckouts, sub: `${money(summary.abandonedCheckoutValue)} · last 30 min`, tone: "bg-peach text-orange-700" },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.label} className="flex items-center gap-3 rounded-[18px] border border-line bg-paper/40 px-3.5 py-3">
                    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", row.tone)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11.5px] font-extrabold text-ink">{row.label}</p>
                      <p className="mt-0.5 text-[10px] font-medium text-muted">{row.sub}</p>
                    </div>
                    <span className="text-[20px] leading-none font-extrabold tracking-[-0.03em] text-ink">{row.value}</span>
                  </div>
                );
              })}
            </div>
          </AdminCard>

          <SaleAlertsCard alerts={data.recentSaleAlerts} />
        </div>
      </div>

      <AdminCard className="p-0 md:p-0">
        <div className="p-5 md:p-6">
          <SectionHeading
            title="Recent orders"
            subtitle="Latest paid and pending orders for this store"
            action={
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[10.5px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand"
              >
                View all <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
        </div>
        <div className="border-t border-line">
          <RecentOrdersTable orders={data.recentOrders} />
        </div>
      </AdminCard>
    </div>
  );
}

/* --------------------------------- SALES --------------------------------- */

function SalesTab({ data }: { data: StoreAnalyticsResponse }) {
  const [period, setPeriod] = useState<PeriodKey>("last7Days");
  const metrics = data.periods[period];
  const trendTotal = data.salesTrend.reduce((sum, point) => sum + point.revenue, 0);
  const bestDay = data.salesTrend.reduce<TrendPoint | null>((best, point) => (!best || point.revenue > best.revenue ? point : best), null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[20px] leading-tight font-extrabold tracking-[-0.03em] text-ink">Sales &amp; Products</h2>
          <p className="mt-1 text-[11.5px] font-medium text-muted">Gross sales, net revenue, orders, AOV and product demand across today, 7 days and 30 days.</p>
        </div>
        <div className="inline-flex rounded-2xl border border-line bg-white p-1" role="tablist" aria-label="Sales period">
          {PERIOD_ORDER.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={period === key}
              onClick={() => setPeriod(key)}
              className={cn(
                "rounded-xl px-3.5 py-2 text-[10.5px] font-extrabold transition-colors duration-200",
                period === key ? "bg-brand text-white" : "text-ink-soft hover:bg-paper hover:text-ink",
              )}
            >
              {PERIOD_LABELS[key]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={TrendingUp} label="Gross Sales" value={money(metrics.grossSales)} sub={`${PERIOD_LABELS[period]} · ${metrics.uniqueSessions.toLocaleString()} unique sessions`} badge={PERIOD_LABELS[period]} />
        <KpiCard icon={Wallet} label="Net Revenue" value={money(metrics.netRevenue)} sub="After fees & refunds estimate" badge={PERIOD_LABELS[period]} />
        <KpiCard icon={ShoppingBag} label="Total Orders" value={metrics.totalOrders} sub={`${metrics.conversionRate.toFixed(2)}% conversion · paid orders only`} badge={PERIOD_LABELS[period]} />
        <KpiCard icon={ChartColumn} label="Average Order Value" value={money(metrics.averageOrderValue)} sub={`Across ${metrics.totalOrders} paid ${metrics.totalOrders === 1 ? "order" : "orders"}`} badge={PERIOD_LABELS[period]} />
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-12">
        <AdminCard className="xl:col-span-8">
          <SectionHeading
            title="Revenue trend"
            subtitle="Paid-order revenue over the last 14 days"
            action={
              <span className="rounded-full bg-paper px-3 py-1.5 text-[10px] font-extrabold text-ink-soft">
                {money(trendTotal)} &middot; 14-day total
              </span>
            }
          />
          <RevenueTrendChart points={data.salesTrend} />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5 text-[10.5px] font-semibold text-muted">
            <span>
              Best day: <span className="font-extrabold text-ink">{bestDay && bestDay.revenue > 0 ? bestDay.label : "—"}</span>
              {bestDay && bestDay.revenue > 0 ? ` · ${money(bestDay.revenue)} (${bestDay.orders} orders)` : ""}
            </span>
            <span>Live orders update every 5 seconds</span>
          </div>
        </AdminCard>

        <AdminCard className="xl:col-span-4">
          <SectionHeading title="Period comparison" subtitle="Gross sales · orders · AOV" />
          <div className="mt-4 space-y-2.5">
            {PERIOD_ORDER.map((key) => {
              const item: PeriodMetrics = data.periods[key];
              const active = period === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPeriod(key)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-[18px] border px-3.5 py-3 text-left transition-colors duration-200",
                    active ? "border-brand/40 bg-lilac/45" : "border-line bg-paper/40 hover:border-brand/25 hover:bg-white",
                  )}
                >
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-extrabold text-ink">{PERIOD_LABELS[key]}</p>
                    <p className="mt-0.5 text-[10px] font-medium break-words text-muted">{item.totalOrders} orders · AOV {money(item.averageOrderValue)}</p>
                  </div>
                  <div className="min-w-0 max-w-[54%] shrink-0 text-right">
                    <p className="text-[12.5px] font-extrabold break-words tabular-nums text-ink">{money(item.grossSales)}</p>
                    <p className="mt-0.5 text-[9.5px] font-bold text-emerald-700">{item.conversionRate.toFixed(2)}% conv.</p>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="mt-4 rounded-2xl bg-paper px-3.5 py-3 text-[10px] leading-relaxed font-medium text-muted">
            <span className="font-extrabold text-ink">Conversion rate</span> = completed orders &divide; unique sessions. Net revenue is an
            estimate after payment fees and refunds.
          </div>
        </AdminCard>
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-12">
        <AdminCard className="p-0 md:p-0 xl:col-span-7">
          <div className="p-5 md:p-6">
            <SectionHeading
              title="Top selling products"
              subtitle="Ranked by 30-day revenue from paid orders"
              action={
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[10px] font-extrabold text-ink-soft">
                  <ShoppingBag className="h-3.5 w-3.5 text-brand" /> {data.topProducts.length} products
                </span>
              }
            />
          </div>
          {data.topProducts.length === 0 ? (
            <p className="border-t border-line px-5 py-10 text-center text-[11.5px] font-medium text-muted md:px-6">
              No product views or sales yet. Browse the storefront to start collecting product analytics.
            </p>
          ) : (
            <div className="divide-y divide-line border-t border-line">
              {data.topProducts.map((product, index) => (
                <div key={product.productId || product.name} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-paper/50 md:px-6">
                  <span className="w-5 shrink-0 text-[10.5px] font-extrabold text-muted">{String(index + 1).padStart(2, "0")}</span>
                  {product.image ? (
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl bg-mist">
                      <Image src={product.image} alt="" fill sizes="44px" className="object-cover" />
                    </span>
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
                      <Package className="h-4 w-4" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-extrabold text-ink">{product.name}</p>
                    <p className="mt-0.5 text-[10px] font-medium text-muted">
                      {compactNumber(product.views)} views &middot; {product.sales} sold
                    </p>
                    <div className="mt-1.5 h-1.5 w-full max-w-[190px] overflow-hidden rounded-full bg-paper">
                      <div
                        className="gradient-brand h-full rounded-full"
                        style={{ width: `${Math.max(6, (product.revenue / Math.max(1, data.topProducts[0]?.revenue ?? 1)) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="min-w-0 max-w-[48%] shrink-0 text-right">
                    <p className="text-[12.5px] font-extrabold break-words tabular-nums text-ink">{money(product.revenue)}</p>
                    <p className="mt-0.5 text-[9.5px] font-semibold text-muted">revenue</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminCard>

        <div className="min-w-0 space-y-5 xl:col-span-5">
          <AdminCard>
            <SectionHeading title="Traffic sources" subtitle="Unique visitor sessions · last 30 days" />
            <TrafficBars sources={data.trafficSources} />
          </AdminCard>

          <AdminCard>
            <SectionHeading
              title="Most viewed products"
              subtitle="Product views · last 30 days"
              action={
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-lilac text-brand-deep">
                  <Eye className="h-4 w-4" />
                </span>
              }
            />
            {data.mostViewedProducts.length === 0 ? (
              <p className="mt-4 text-[11px] font-medium text-muted">No product views yet.</p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {data.mostViewedProducts.slice(0, 5).map((product, index) => (
                  <div key={product.productId || product.name} className="flex items-center gap-3 rounded-[18px] border border-line bg-paper/40 px-3.5 py-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-extrabold text-ink-soft">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-extrabold text-ink">{product.name}</p>
                      <p className="mt-0.5 text-[10px] font-medium break-words text-muted">{product.sales} sold &middot; {money(product.revenue)} revenue</p>
                    </div>
                    <span className="shrink-0 text-right">
                      <span className="block text-[12px] leading-none font-extrabold text-ink">{compactNumber(product.views)}</span>
                      <span className="mt-0.5 block text-[8.5px] font-bold tracking-[0.08em] text-muted uppercase">views</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </div>
      </div>

      <AdminCard className="p-0 md:p-0">
        <div className="p-5 md:p-6">
          <SectionHeading title="Recent orders" subtitle="Latest orders with status, customer and amount" />
        </div>
        <div className="border-t border-line">
          <RecentOrdersTable orders={data.recentOrders} />
        </div>
      </AdminCard>
    </div>
  );
}

function RevenueTrendChart({ points }: { points: TrendPoint[] }) {
  const max = Math.max(1, ...points.map((point) => point.revenue));
  return (
    <div className="mt-5">
      <div className="flex h-[190px] items-end gap-1.5 sm:gap-2" role="img" aria-label="Revenue trend over the last 14 days">
        {points.map((point) => (
          <div key={point.date} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
            <div className="relative flex w-full flex-1 items-end">
              <div
                title={`${point.label}: ${money(point.revenue)} · ${point.orders} orders`}
                className={cn("w-full rounded-t-[7px] transition-all duration-500", point.revenue > 0 ? "gradient-brand" : "bg-line")}
                style={{ height: `${point.revenue > 0 ? Math.max(7, (point.revenue / max) * 100) : 2}%` }}
              />
              <span className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 rounded-lg bg-ink px-2 py-1 text-[9px] font-bold whitespace-nowrap text-white group-hover:block">
                {money(point.revenue)}
              </span>
            </div>
            <span className="truncate text-[8.5px] font-bold text-muted">{point.label.split(" ")[1]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TrafficBars({ sources }: { sources: TrafficSourceMetric[] }) {
  const max = Math.max(1, ...sources.map((source) => source.visitors));
  const total = sources.reduce((sum, source) => sum + source.visitors, 0);
  if (total === 0) {
    return <p className="mt-4 text-[11px] font-medium text-muted">No traffic recorded in the last 30 days.</p>;
  }
  return (
    <div className="mt-4 space-y-3.5">
      {sources.map((source) => (
        <div key={source.source}>
          <div className="flex items-center justify-between gap-3 text-[11.5px]">
            <span className="inline-flex items-center gap-2 font-extrabold text-ink">
              <span className={cn("h-2.5 w-2.5 rounded-full", SOURCE_COLOR[source.source] ?? "bg-brand")} />
              {source.source}
            </span>
            <span className="font-extrabold text-ink">
              {source.share.toFixed(1)}%
              <span className="ml-1.5 text-[10px] font-semibold text-muted">{source.visitors.toLocaleString()}</span>
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper">
            <div
              className={cn("h-full rounded-full transition-[width] duration-700", SOURCE_COLOR[source.source] ?? "bg-brand")}
              style={{ width: `${Math.max(source.visitors > 0 ? 5 : 0, (source.visitors / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
      <div className="flex items-center justify-between rounded-2xl bg-paper px-3.5 py-2.5 text-[10px] font-semibold text-muted">
        <span>Attribution: Direct, Instagram/Social, Google Search, Referral</span>
        <span className="font-extrabold text-ink">{total.toLocaleString()} sessions</span>
      </div>
    </div>
  );
}

/* --------------------------------- FUNNEL -------------------------------- */

function FunnelTab({ data }: { data: StoreAnalyticsResponse }) {
  const stages = data.funnel;
  const top = Math.max(1, stages[0]?.value ?? 1);
  const dropOffs = stages.slice(1).map((stage, index) => {
    const previous = stages[index];
    const lost = Math.max(0, previous.value - stage.value);
    const rate = previous.value > 0 ? (lost / previous.value) * 100 : 0;
    return { from: previous.label, to: stage.label, lost, rate };
  });
  const biggestDrop = dropOffs.reduce((worst, item) => (item.rate > worst.rate ? item : worst), dropOffs[0] ?? { from: "", to: "", lost: 0, rate: 0 });

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Zap} label="Conversion Rate" value={`${data.periods.last30Days.conversionRate.toFixed(2)}%`} sub={`${data.periods.last30Days.totalOrders} paid orders ÷ ${data.periods.last30Days.uniqueSessions.toLocaleString()} unique sessions`} badge="30D" />
        <KpiCard icon={Wallet} label="Average Order Value" value={money(data.periods.last30Days.averageOrderValue)} sub={`${data.periods.last30Days.totalOrders} paid orders · 30 days`} badge="30D" />
        <KpiCard icon={Clock} label="Abandoned Checkouts" value={data.summary.abandonedCheckouts} sub={`${money(data.summary.abandonedCheckoutValue)} left in checkout · last 30 min`} badge="30 min" />
        <KpiCard icon={ShoppingBag} label="Live Cart Value" value={money(data.live.liveCartTotalValue)} sub={`${data.live.usersWithCarts} active ${data.live.usersWithCarts === 1 ? "cart" : "carts"} · ${data.live.usersInCheckout} in checkout now`} badge="Live" />
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-12">
        <AdminCard className="xl:col-span-8">
          <SectionHeading
            title="Cart & checkout funnel"
            subtitle="Last 30 days · unique sessions reaching each stage"
            action={
              <span className="rounded-full bg-paper px-3 py-1.5 text-[10px] font-extrabold text-ink-soft">
                {stages[0]?.value.toLocaleString() ?? 0} sessions &rarr; {stages[4]?.value ?? 0} orders
              </span>
            }
          />
          <div className="mt-5 space-y-5">
            {stages.map((stage, index) => {
              const width = (stage.value / top) * 100;
              return (
                <div key={stage.key}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-[12px] font-extrabold text-ink">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-paper text-[10px] font-extrabold text-muted">
                        {index + 1}
                      </span>
                      {stage.label}
                    </span>
                    <span className="text-right">
                      <span className="text-[13px] font-extrabold text-ink">{compactNumber(stage.value)}</span>
                      {index > 0 ? (
                        <span className={cn("ml-2 text-[10px] font-bold", stage.conversionFromPrevious >= 50 ? "text-emerald-700" : "text-[#b7791f]")}>
                          {stage.conversionFromPrevious.toFixed(1)}% of previous
                        </span>
                      ) : (
                        <span className="ml-2 text-[10px] font-bold text-muted">100%</span>
                      )}
                    </span>
                  </div>
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-paper">
                    <div
                      className={cn("h-full rounded-full transition-[width] duration-700", index === stages.length - 1 ? "bg-[var(--ui-brand-deep)]" : "gradient-brand")}
                      style={{ width: `${Math.max(stage.value > 0 ? 2 : 0, width)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-5 rounded-2xl bg-paper px-3.5 py-3 text-[10.5px] leading-relaxed font-medium text-muted">
            <span className="font-extrabold text-ink">How it is measured:</span> conversion rate = completed paid orders &divide; unique
            sessions. An abandoned checkout is a session that fired <span className="font-mono text-[10px]">BEGIN_CHECKOUT</span> without an{" "}
            <span className="font-mono text-[10px]">ORDER_PAID</span> within 30 minutes (excluding shoppers currently in checkout).
          </p>
        </AdminCard>

        <div className="min-w-0 space-y-5 xl:col-span-4">
          <AdminCard>
            <SectionHeading title="Live funnel right now" subtitle="Active shoppers in the last 60 seconds" />
            <div className="mt-4 space-y-2.5">
              {[
                { label: "Active carts", value: data.live.usersWithCarts, sub: `${money(data.live.liveCartTotalValue)} cart value`, tone: "bg-mint text-emerald-700", icon: ShoppingBag },
                { label: "In checkout now", value: data.live.usersInCheckout, sub: "On checkout / payment screen", tone: "bg-lilac text-brand-deep", icon: Wallet },
                { label: "Abandoned (30 min)", value: data.summary.abandonedCheckouts, sub: `${money(data.summary.abandonedCheckoutValue)} recoverable`, tone: "bg-peach text-orange-700", icon: Clock },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.label} className="flex items-center gap-3 rounded-[18px] border border-line bg-paper/40 px-3.5 py-3">
                    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", row.tone)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11.5px] font-extrabold text-ink">{row.label}</p>
                      <p className="mt-0.5 text-[10px] font-medium text-muted">{row.sub}</p>
                    </div>
                    <span className="text-[20px] leading-none font-extrabold tracking-[-0.03em] text-ink">{row.value}</span>
                  </div>
                );
              })}
            </div>
          </AdminCard>

          <AdminCard>
            <SectionHeading
              title="Checkout health"
              subtitle="Signals to act on"
              action={
                <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
                  <Sparkles className="h-4 w-4" />
                </span>
              }
            />
            <div className="mt-4 space-y-2.5">
              <div className="rounded-[18px] border border-line bg-paper/40 px-3.5 py-3">
                <p className="text-[10px] font-extrabold tracking-[0.1em] text-muted uppercase">Biggest drop-off</p>
                <p className="mt-1 text-[12px] font-extrabold text-ink">
                  {biggestDrop.from} &rarr; {biggestDrop.to}
                </p>
                <p className="mt-0.5 text-[10.5px] font-medium text-muted">
                  {biggestDrop.rate.toFixed(1)}% drop · {compactNumber(biggestDrop.lost)} sessions lost
                </p>
              </div>
              <div className="rounded-[18px] border border-line bg-paper/40 px-3.5 py-3">
                <p className="text-[10px] font-extrabold tracking-[0.1em] text-muted uppercase">Abandoned cart value</p>
                <p className="mt-1 text-[12px] font-extrabold text-ink">{money(data.summary.abandonedCheckoutValue)}</p>
                <p className="mt-0.5 text-[10.5px] font-medium text-muted">
                  Across {data.summary.abandonedCheckouts} abandoned {data.summary.abandonedCheckouts === 1 ? "checkout" : "checkouts"} in the last 30 minutes.
                </p>
              </div>
              <div className="rounded-[18px] border border-line bg-paper/40 px-3.5 py-3">
                <p className="text-[10px] font-extrabold tracking-[0.1em] text-muted uppercase">Live cart value</p>
                <p className="mt-1 text-[12px] font-extrabold text-ink">{money(data.live.liveCartTotalValue)}</p>
                <p className="mt-0.5 text-[10.5px] font-medium text-muted">
                  Sitting in {data.live.usersWithCarts} active {data.live.usersWithCarts === 1 ? "cart" : "carts"} right now.
                </p>
              </div>
            </div>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- PLATFORM ------------------------------- */

function PlatformTab({ storeData, platform }: { storeData: StoreAnalyticsResponse; platform: PlatformOwnerAnalytics }) {
  const flagship = platform.flagshipStore;
  const totalStores = Math.max(1, platform.activeStores + platform.dormantStores);
  const activeShare = (platform.activeStores / totalStores) * 100;
  const ownerShare = Math.min(100, Math.max(2, platform.storeOwnerConversionRate));
  const maxRevenue = Math.max(1, ...platform.storesLeaderboard.map((row) => row.revenue));
  const customersShare = platform.totalUsers > 0 ? ((platform.totalUsers - platform.totalStoreOwners) / platform.totalUsers) * 100 : 100;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Globe}
          label="Total Platform GMV"
          value={money(platform.totalPlatformGMV)}
          sub="Combined 30-day sales across every store on YokaMart"
          tone="accent"
          badge="30D"
        />
        <KpiCard
          icon={Wallet}
          label="Platform Revenue"
          value={money(platform.totalPlatformRevenue)}
          sub={`Commission ${money(platform.platformCommission)} + subscriptions ${money(platform.subscriptionRevenue)}`}
          badge={`${(platform.commissionRate * 100).toFixed(0)}% seller fee`}
        />
        <KpiCard
          icon={Users}
          label="Total Store Owners"
          value={platform.totalStoreOwners}
          sub={`${platform.storeOwnerConversionRate.toFixed(2)}% of ${platform.totalUsers.toLocaleString()} registered users own a store`}
          badge="Ecosystem"
        />
        <KpiCard
          icon={Activity}
          label="Platform-Wide Online"
          value={platform.totalActiveShoppersAcrossPlatform}
          sub={`${platform.activeStores} active · ${platform.dormantStores} dormant stores · ${money(platform.totalLiveCartValue)} in live carts`}
          live
        />
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-12">
        <AdminCard className="xl:col-span-4">
          <SectionHeading title="Merchant health" subtitle="Store status over the last 30 days" />
          <div className="mt-5 flex items-end gap-2">
            <span className="text-[32px] leading-none font-extrabold tracking-[-0.04em] text-ink">{platform.activeStores}</span>
            <span className="pb-0.5 text-[11px] font-bold text-muted">active of {totalStores} stores</span>
          </div>
          <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-paper">
            <div className="h-full bg-brand" style={{ width: `${activeShare}%` }} />
            <div className="h-full bg-[#e2dfe9]" style={{ width: `${100 - activeShare}%` }} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-[18px] border border-brand/15 bg-mint/60 px-3.5 py-3">
              <p className="text-[9px] font-extrabold tracking-[0.1em] text-emerald-800/70 uppercase">Active stores</p>
              <p className="mt-1 text-[18px] leading-none font-extrabold text-emerald-800">{platform.activeStores}</p>
              <p className="mt-1 text-[9.5px] font-medium text-emerald-800/70">Sale or traffic in 30 days</p>
            </div>
            <div className="rounded-[18px] border border-line bg-paper/60 px-3.5 py-3">
              <p className="text-[9px] font-extrabold tracking-[0.1em] text-muted uppercase">Dormant stores</p>
              <p className="mt-1 text-[18px] leading-none font-extrabold text-ink">{platform.dormantStores}</p>
              <p className="mt-1 text-[9.5px] font-medium text-muted">No sale or traffic in 30 days</p>
            </div>
          </div>
        </AdminCard>

        <AdminCard className="xl:col-span-4">
          <SectionHeading title="User ecosystem" subtitle="Registered users vs store owners" />
          <div className="mt-5 flex items-end justify-between gap-3">
            <div>
              <p className="text-[32px] leading-none font-extrabold tracking-[-0.04em] text-ink">{platform.totalUsers.toLocaleString()}</p>
              <p className="mt-1 text-[11px] font-bold text-muted">Registered users</p>
            </div>
            <div className="text-right">
              <p className="text-[22px] leading-none font-extrabold tracking-[-0.03em] text-brand">{platform.totalStoreOwners}</p>
              <p className="mt-1 text-[10px] font-bold text-muted">Store owners</p>
            </div>
          </div>
          <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-paper">
            <div className="h-full bg-[#dcd8e8]" style={{ width: `${customersShare}%` }} />
            <div className="h-full bg-brand" style={{ width: `${Math.max(1.5, 100 - customersShare)}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#dcd8e8]" /> Customers {platform.totalCustomers.toLocaleString()}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand" /> Store owners {platform.totalStoreOwners}</span>
          </div>
          <div className="mt-4 rounded-[18px] bg-lilac/60 px-3.5 py-3">
            <p className="text-[10px] font-extrabold tracking-[0.1em] text-brand-deep uppercase">User → store conversion</p>
            <p className="mt-1 text-[20px] leading-none font-extrabold text-brand-deep">{platform.storeOwnerConversionRate.toFixed(2)}%</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
              <div className="h-full rounded-full bg-brand" style={{ width: `${ownerShare}%` }} />
            </div>
            <p className="mt-1.5 text-[9.5px] font-medium text-brand-deep/70">Share of registered users who opened a store.</p>
          </div>
        </AdminCard>

        <AdminCard className="xl:col-span-4">
          <SectionHeading
            title="Your flagship store"
            subtitle="store_main · YokaMart"
            action={
              <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[8.5px] font-extrabold tracking-[0.06em] text-white uppercase">
                Main
              </span>
            }
          />
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-[18px] border border-line bg-paper/40 px-3.5 py-3">
              <p className="text-[9px] font-extrabold tracking-[0.1em] text-muted uppercase">30D gross sales</p>
              <p className="mt-1 text-[clamp(11px,1.05vw,14px)] leading-tight font-extrabold break-words tabular-nums text-ink">{money(flagship.grossSales30d)}</p>
              <p className="mt-1 text-[9.5px] font-medium break-words text-muted">{flagship.orders30d} orders · {flagship.conversionRate30d.toFixed(2)}% conv.</p>
            </div>
            <div className="rounded-[18px] border border-line bg-paper/40 px-3.5 py-3">
              <p className="text-[9px] font-extrabold tracking-[0.1em] text-muted uppercase">Today</p>
              <p className="mt-1 text-[clamp(11px,1.05vw,14px)] leading-tight font-extrabold break-words tabular-nums text-ink">{money(flagship.grossSalesToday)}</p>
              <p className="mt-1 text-[9.5px] font-medium text-muted">Abandoned 30m: {flagship.abandonedCheckouts}</p>
            </div>
            <div className="rounded-[18px] border border-line bg-paper/40 px-3.5 py-3">
              <p className="text-[9px] font-extrabold tracking-[0.1em] text-muted uppercase">Live now</p>
              <p className="mt-1 text-[clamp(12px,1.1vw,15px)] leading-tight font-extrabold break-words text-ink">{flagship.onlineNow} online</p>
              <p className="mt-1 text-[9.5px] font-medium break-words text-muted">{flagship.activeCarts} carts · {money(flagship.liveCartValue)}</p>
            </div>
            <div className="rounded-[18px] border border-line bg-paper/40 px-3.5 py-3">
              <p className="text-[9px] font-extrabold tracking-[0.1em] text-muted uppercase">Top product</p>
              <p className="mt-1 truncate text-[11.5px] leading-tight font-extrabold text-ink">{flagship.topProduct}</p>
              <p className="mt-1 text-[clamp(9px,0.82vw,10.5px)] font-medium break-words text-muted">{money(flagship.topProductRevenue)} · 30D</p>
            </div>
          </div>
          <Link
            href="/admin?store=store-yokamart"
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border border-line bg-white px-4 py-2.5 text-[11px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand"
          >
            Open flagship dashboard <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <p className="mt-2 text-center text-[9.5px] font-medium text-muted">
            {storeData.storeId === FLAGSHIP_STORE_ID
              ? "Live, Sales and Funnel tabs are showing your flagship store."
              : `You are previewing ${storeData.storeName} in the other tabs.`}
          </p>
        </AdminCard>
      </div>

      <AdminCard className="p-0 md:p-0">
        <div className="p-5 md:p-6">
          <SectionHeading
            title="Stores performance & live traffic"
            subtitle="Every store ranked by 30-day revenue, with live shoppers and merchant health"
            action={
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[10px] font-extrabold text-ink-soft">
                <Store className="h-3.5 w-3.5 text-brand" /> {platform.storesLeaderboard.length} stores
              </span>
            }
          />
        </div>
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full min-w-[920px] text-left">
            <thead>
              <tr className="border-b border-line bg-paper/60 text-[9.5px] font-extrabold tracking-[0.1em] text-muted uppercase">
                <th className="px-5 py-3.5 md:pl-6">Store</th>
                <th className="px-4 py-3.5">Owner</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Online now</th>
                <th className="px-4 py-3.5">Orders 30D</th>
                <th className="px-4 py-3.5">Conversion</th>
                <th className="px-4 py-3.5">30D Revenue</th>
                <th className="px-5 py-3.5 text-right md:pr-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {platform.storesLeaderboard.map((row) => (
                <tr key={row.storeId} className="transition-colors hover:bg-paper/50">
                  <td className="px-5 py-4 md:pl-6">
                    <div className="flex items-center gap-3">
                      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl", row.isPlatformMain ? "gradient-brand text-white" : "bg-lilac text-brand-deep")}>
                        <Store className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-[12px] font-extrabold text-ink">
                          {row.storeName}
                          {row.isPlatformMain ? (
                            <span className="rounded-full bg-ink px-1.5 py-0.5 text-[7.5px] font-extrabold tracking-[0.06em] text-white uppercase">Main</span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 truncate text-[9.5px] font-semibold text-muted">
                          /store/{row.slug} &middot; {row.plan === "pro" ? "Merchant Pro" : "Starter"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <p className="truncate text-[11px] font-bold text-ink">{row.ownerName}</p>
                    <p className="mt-0.5 truncate text-[9.5px] font-medium text-muted">{row.ownerEmail}</p>
                  </td>
                  <td className="px-4 py-4">
                    <Pill className={row.status === "active" ? "bg-mint text-emerald-700" : "bg-paper text-muted"}>
                      {row.status === "active" ? "Active" : "Dormant"}
                    </Pill>
                  </td>
                  <td className="px-4 py-4">
                    {row.onlineNow > 0 ? (
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold text-emerald-700">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-70" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        </span>
                        {row.onlineNow} online
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-muted">0 online</span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-[11.5px] font-extrabold text-ink">{row.orders}</td>
                  <td className="px-4 py-4 text-[11.5px] font-bold text-ink-soft">{row.conversionRate.toFixed(2)}%</td>
                  <td className="px-4 py-4">
                    <p className="text-[12px] font-extrabold text-ink">{money(row.revenue)}</p>
                    <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-paper">
                      <div className="gradient-brand h-full rounded-full" style={{ width: `${Math.max(row.revenue > 0 ? 5 : 0, (row.revenue / maxRevenue) * 100)}%` }} />
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right md:pr-6">
                    <Link
                      href={row.isPlatformMain ? "/admin?store=store-yokamart" : `/admin?store=${encodeURIComponent(row.storeId)}&from=platform`}
                      className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand"
                    >
                      {row.isPlatformMain ? "Open flagship" : "Open dashboard"} <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3.5 text-[10.5px] font-medium text-muted md:px-6">
          <span>Active = made a paid sale or received traffic in the last 30 days.</span>
          <span>
            Platform commission {money(platform.platformCommission)} &middot; subscriptions {money(platform.subscriptionRevenue)}
          </span>
        </div>
      </AdminCard>
    </div>
  );
}
