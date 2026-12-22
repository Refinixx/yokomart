"use client";

/* eslint-disable react-hooks/set-state-in-effect -- delivery rules are hydrated from localStorage after mount */

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CircleAlert,
  Download,
  Package,
  Plug,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";
import RevenueChart from "@/components/admin/RevenueChart";
import { AdminCard, SectionHeading, Toggle } from "@/components/admin/ui";
import { useStore } from "@/components/providers/StoreProvider";
import {
  ACTIVITIES,
  ADMIN_CUSTOMERS,
  ADMIN_ORDERS,
  OVERVIEW_STATS,
  type OrderStatus,
  type RangeKey,
} from "@/lib/admin-data";
import { PRODUCTS } from "@/lib/products";
import { loadDelivery, saveDelivery, type DeliverySettings } from "@/lib/delivery";
import { cn, compactNumber, money, whole } from "@/lib/format";
import { useStoreRegistry } from "@/lib/stores";

import { useCurrency } from "@/lib/use-currency";
export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  Processing: "bg-lilac text-brand-deep",
  Shipped: "bg-sky text-blue-700",
  Delivered: "bg-lilac text-brand-deep",
  Refunded: "bg-rose text-rose-600",
  Cancelled: "bg-mist text-muted",
};

const TONES = {
  peach: {
    card: "border-[#ffe2cf] bg-gradient-to-br from-[#fff6ef] to-[#ffe7d8]",
    icon: "bg-white text-orange-600 shadow-[0_10px_20px_-14px_rgba(180,80,20,0.6)]",
    stroke: "#f08a3c",
  },
  sky: {
    card: "border-[#d4e6ff] bg-gradient-to-br from-[#f1f7ff] to-[#dcebff]",
    icon: "bg-white text-blue-600 shadow-[0_10px_20px_-14px_rgba(30,90,200,0.6)]",
    stroke: "#3b8df5",
  },
  mint: {
    card: "border-[#cdeedc] bg-gradient-to-br from-[#f0fbf5] to-[#ddf5e8]",
    icon: "bg-white text-emerald-700 shadow-[0_10px_20px_-14px_rgba(20,120,80,0.5)]",
    stroke: "#3bb782",
  },
  lilac: {
    card: "border-[#e0d8ff] bg-gradient-to-br from-[#f6f2ff] to-[#eae3ff]",
    icon: "bg-white text-brand shadow-[0_10px_20px_-14px_rgba(80,60,220,0.55)]",
    stroke: "#7c5cf7",
  },
} as const;

const STAT_ICONS = {
  revenue: TrendingUp,
  orders: ShoppingBag,
  customers: Users,
  conversion: Sparkles,
} as const;

function Sparkline({ values, color }: { values: readonly number[]; color: string }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = Math.max(1, max - min);
  const points = values
    .map((value, index) => `${(index / (values.length - 1)) * 92} ${30 - ((value - min) / range) * 22}`)
    .join(" ");
  return (
    <svg viewBox="0 0 92 32" className="h-8 w-[92px]" aria-hidden="true">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function AdminOverview() {
  useCurrency();
  const { pushToast } = useStore();
  const registry = useStoreRegistry();
  const activeAccount = registry.accounts.find((account) => account.id === registry.activeId) ?? null;
  const ownerFirstName = activeAccount?.owner.fullName?.trim().split(/\s+/)[0] || "Williams";
  const needsSetup = Boolean(activeAccount && !activeAccount.store.launchedAt);
  const [range, setRange] = useState<RangeKey>("30D");
  const [delivery, setDelivery] = useState<DeliverySettings | null>(null);

  useEffect(() => {
    setDelivery(loadDelivery());
  }, []);

  const updateDelivery = (patch: Partial<DeliverySettings>) => {
    if (!delivery) return;
    const next = { ...delivery, ...patch };
    setDelivery(next);
    saveDelivery(next);
  };

  const recentOrders = ADMIN_ORDERS.slice(0, 5);
  const topProducts = [...PRODUCTS].sort((a, b) => b.sold - a.sold).slice(0, 5);
  const lowStock = PRODUCTS.filter((product) => product.stock <= 9).sort((a, b) => a.stock - b.stock);
  const topCustomers = [...ADMIN_CUSTOMERS].sort((a, b) => b.spent - a.spent).slice(0, 4);
  const maxSold = topProducts[0]?.sold ?? 1;

  return (
    <div className="space-y-5">
      {needsSetup && activeAccount ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-brand/20 bg-lilac/45 px-4 py-3.5 md:px-5">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-brand">
              <Sparkles className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="text-[12.5px] font-extrabold text-ink">Welcome, {activeAccount.owner.fullName} &mdash; your seller account is verified.</p>
              <p className="mt-0.5 text-[11px] leading-relaxed font-medium text-ink-soft/80">
                This is your own {activeAccount.store.name} admin workspace. Finish setting up your store from the Store builder.
              </p>
            </div>
          </div>
          <Link href="/admin/create-store" className="btn-solid inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[11px] font-extrabold text-white">
            Open store builder
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      ) : null}
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow-pill mb-2.5">Friday, December 18 · Store overview</span>
          <h1 className="mt-2 text-[28px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">
            Good morning, {ownerFirstName} <span aria-hidden="true">☀️</span>
          </h1>
          <p className="mt-1.5 text-[13px] font-medium text-muted">
            Here&apos;s how YokaMart is doing today — and where the next win is hiding.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => pushToast("Report exported", "overview-dec-2026.csv has been prepared (demo).", "success")}
            className="inline-flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5 text-xs font-bold text-ink-soft shadow-sm transition hover:border-brand/30 hover:text-brand"
          >
            <Download className="h-4 w-4" />
            Export report
          </button>
          <Link
            href="/admin/products?new=1"
            className="btn-solid inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold text-white shadow-[0_14px_26px_-14px_rgba(70,60,230,0.9)] transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" />
            Add product
          </Link>
        </div>
      </div>

      {/* Welcome banner */}
      <section className="promo-gradient relative overflow-hidden rounded-[28px] p-4 text-white shadow-[0_28px_54px_-28px_rgba(50,45,190,0.75)] sm:p-5 md:p-7">
        <div className="absolute -top-20 -right-14 h-64 w-64 rounded-full border border-white/15" />
        <div className="absolute top-6 right-16 h-80 w-80 rounded-full border border-white/10" />
        <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-white/10 blur-2xl" />

        <div className="relative flex flex-col justify-between gap-4 md:gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-extrabold tracking-[0.12em] uppercase backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-butter" />
              December goal
            </span>
            <h2 className="mt-2.5 text-[21px] leading-[1.1] font-extrabold tracking-[-0.03em] sm:text-[24px] md:text-[30px]">
              You&apos;re <span className="text-butter">79%</span> toward your $75k month.
            </h2>
            <p className="mt-2 hidden max-w-xl text-[12.5px] leading-relaxed text-white/75 sm:block">
              Only $15,690 to go with 13 days left. Your best day so far was Dec 14 at $2,830 — keep the
              momentum going with the holiday edit.
            </p>
            <div className="mt-3.5 max-w-xl sm:mt-4">
              <div className="flex items-center justify-between text-[11px] font-bold text-white/80">
                <span>$59,310 earned</span>
                <span>$75,000 goal</span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/20">
                <div className="h-full w-[79%] rounded-full bg-gradient-to-r from-butter via-[#ffe89a] to-white" />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 md:mt-5 md:gap-2.5">
              <Link
                href="/admin/analytics"
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2 text-[11px] font-extrabold text-ink shadow-lg transition hover:bg-butter sm:px-4 sm:py-2.5 sm:text-xs"
              >
                View insights
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/admin/integrations"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-3.5 py-2 text-[11px] font-bold text-white backdrop-blur transition hover:bg-white/20 sm:px-4 sm:py-2.5 sm:text-xs"
              >
                <Plug className="h-3.5 w-3.5" />
                <span className="sm:hidden">Yoka Store</span>
                <span className="hidden sm:inline">Open Yoka Store</span>
              </Link>
            </div>
          </div>

          <div className="hidden shrink-0 items-center gap-4 self-start rounded-[24px] border border-white/20 bg-white/10 p-4 backdrop-blur lg:flex lg:self-auto">
            <div className="relative h-[92px] w-[92px]">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="10" />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="#f6d960"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 40 * 0.79} ${2 * Math.PI * 40}`}
                />
              </svg>
              <span className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg leading-none font-extrabold">79%</span>
                <span className="mt-0.5 text-[9px] font-bold tracking-wide text-white/60 uppercase">of goal</span>
              </span>
            </div>
            <div>
              <p className="text-[10px] font-extrabold tracking-[0.12em] text-white/60 uppercase">Pace check</p>
              <p className="mt-1 text-sm font-extrabold">Ahead of schedule</p>
              <p className="mt-1 text-[11px] leading-relaxed text-white/70">
                +12.8% vs. last month. <br />
                On track to hit $78.4k.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {OVERVIEW_STATS.map((stat) => {
          const tone = TONES[stat.tone];
          const Icon = STAT_ICONS[stat.icon];
          return (
            <div
              key={stat.label}
              className={cn("relative overflow-hidden rounded-[22px] border p-3.5 sm:rounded-[24px] sm:p-5", tone.card)}
            >
              <div className="flex items-start justify-between gap-2 sm:gap-3">
                <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl sm:h-10 sm:w-10 sm:rounded-2xl", tone.icon)}>
                  <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                </span>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-white/75 px-2 py-1 text-[9.5px] font-extrabold text-emerald-700 sm:gap-1 sm:px-2.5 sm:text-[10.5px]">
                  <TrendingUp className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  {stat.delta}
                </span>
              </div>
              <p className="mt-3 text-[10.5px] font-bold text-ink-soft/70 sm:mt-4 sm:text-[11.5px]">{stat.label}</p>
              <div className="mt-0.5 flex items-end justify-between gap-2">
                <p className="text-[22px] leading-tight font-extrabold tracking-[-0.035em] text-ink sm:text-[28px]">
                  {stat.value}
                </p>
                <span className="hidden sm:block">
                  <Sparkline values={stat.spark} color={tone.stroke} />
                </span>
              </div>
              <p className="mt-1 hidden text-[10.5px] font-semibold text-ink-soft/55 sm:block">{stat.note}</p>
            </div>
          );
        })}
      </div>

      {/* Main grid */}
      <div className="grid gap-5 xl:grid-cols-12">
        <div className="min-w-0 space-y-5 xl:col-span-8">
          <AdminCard>
            <RevenueChart range={range} onRangeChange={setRange} />
            <div className="mt-5 grid gap-2.5 border-t border-line pt-4 sm:grid-cols-3">
              {[
                { label: "Average order value", value: "$88.10" },
                { label: "Orders", value: "1,284" },
                { label: "Conversion rate", value: "3.84%" },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl bg-paper px-4 py-3">
                  <p className="text-[10.5px] font-semibold text-muted">{item.label}</p>
                  <p className="mt-0.5 text-base font-extrabold tracking-[-0.02em] text-ink">{item.value}</p>
                </div>
              ))}
            </div>
          </AdminCard>

          <AdminCard className="p-0 md:p-0">
            <div className="p-5 md:p-6">
              <SectionHeading
                title="Recent orders"
                subtitle="Latest purchases across your native storefront"
                action={
                  <Link
                    href="/admin/orders"
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand"
                  >
                    View all
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left md:min-w-[680px]">
                <thead>
                  <tr className="border-y border-line bg-paper/70 text-[10px] font-extrabold tracking-[0.1em] text-muted uppercase">
                    <th className="px-5 py-3 font-extrabold md:pl-6">Order</th>
                    <th className="px-4 py-3 font-extrabold">Customer</th>
                    <th className="hidden px-4 py-3 font-extrabold md:table-cell">Date</th>
                    <th className="hidden px-4 py-3 font-extrabold md:table-cell">Items</th>
                    <th className="px-4 py-3 font-extrabold">Total</th>
                    <th className="px-4 py-3 font-extrabold">Status</th>
                    <th className="px-5 py-3 md:pr-6" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="group transition hover:bg-paper/60">
                      <td className="px-5 py-3.5 text-xs font-extrabold text-ink md:pl-6">#{order.id}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          {order.avatar ? (
                            <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full">
                              <Image src={order.avatar} alt="" fill sizes="32px" className="object-cover" />
                            </span>
                          ) : (
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky text-[10px] font-extrabold text-blue-700">
                              {order.customer
                                .split(" ")
                                .map((part) => part[0])
                                .join("")}
                            </span>
                          )}
                          <span className="truncate text-xs font-bold text-ink">{order.customer}</span>
                        </div>
                      </td>
                      <td className="hidden px-4 py-3.5 text-xs font-medium text-muted md:table-cell">
                        {order.date.replace(", 2026", "")} · {order.time}
                      </td>
                      <td className="hidden px-4 py-3.5 text-xs font-semibold text-ink-soft md:table-cell">
                        {order.items.reduce((sum, item) => sum + item.qty, 0)}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-extrabold text-ink">{money(order.total)}</td>
                      <td className="px-4 py-3.5">
                        <span className={cn("pill", ORDER_STATUS_STYLES[order.status])}>{order.status}</span>
                      </td>
                      <td className="px-5 py-3.5 text-right md:pr-6">
                        <Link
                          href="/admin/orders"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition group-hover:bg-lilac group-hover:text-brand-deep"
                          aria-label={`View order ${order.id}`}
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AdminCard>
        </div>

        {/* Right rail */}
        <div className="min-w-0 space-y-5 xl:col-span-4">
          <AdminCard>
            <SectionHeading
              title="Yoka Store"
              subtitle="Where your products are selling"
              action={
                <Link href="/admin/integrations" className="text-[11px] font-extrabold text-brand hover:text-brand-deep">
                  Manage
                </Link>
              }
            />
            <div className="mt-4 space-y-2.5">
              <div className="rounded-2xl border border-brand/15 bg-lilac/45 p-3.5">
                <div className="flex items-center gap-3">
                  <span className="gradient-brand flex h-9 w-9 items-center justify-center rounded-xl text-white">
                    <Store className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-ink">YokaMart Store</p>
                    <p className="text-[10.5px] font-semibold text-muted">Native · Primary channel</p>
                  </div>
                  <span className="pill bg-white text-emerald-700 shadow-sm">Live</span>
                </div>
                <div className="mt-3 flex items-center justify-between text-[10.5px] font-bold text-ink-soft">
                  <span>100% of orders</span>
                  <span>{PRODUCTS.length} products live</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white">
                  <div className="gradient-brand h-full w-full rounded-full" />
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line bg-paper/50 p-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-muted">
                  <Plug className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-ink-soft">More sales channels coming later</p>
                  <p className="truncate text-[10.5px] font-medium text-muted">Shopify and WooCommerce are planned as future features.</p>
                </div>
              </div>
            </div>
            <p className="mt-3.5 flex items-start gap-2 rounded-xl bg-paper px-3 py-2.5 text-[10.5px] leading-relaxed font-medium text-muted">
              <Plug className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
              Yoka Store is your only active sales channel for now — everything is managed natively in Merchant Studio.
            </p>
          </AdminCard>

          <AdminCard className="hidden xl:block">
            <SectionHeading
              title="Top products"
              subtitle="Best sellers this month"
              action={
                <Link href="/admin/products?new=1" className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand">
            All products
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
              }
            />
            <div className="mt-4 space-y-3.5">
              {topProducts.map((product) => (
                <div key={product.id} className="flex items-center gap-3">
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl bg-mist">
                    <Image src={product.image} alt="" fill sizes="44px" className="object-cover" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-extrabold text-ink">{product.name}</p>
                      <span className="shrink-0 text-[11px] font-extrabold text-ink">{whole(product.price * product.sold)}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-mist">
                        <span
                          className="gradient-brand block h-full rounded-full"
                          style={{ width: `${Math.max(12, (product.sold / maxSold) * 100)}%` }}
                        />
                      </span>
                      <span className="w-14 shrink-0 text-right text-[10px] font-bold text-muted">
                        {product.sold} sold
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>

        </div>
      </div>

      {/* Delivery + low stock */}
      <div className="grid gap-5 xl:grid-cols-12">
        <AdminCard className="min-w-0 xl:col-span-7">
          <SectionHeading
            title="Delivery & shipping rates"
            subtitle="Live rules your bag and checkout use right now"
            action={
              <Link href="/admin/settings?tab=delivery" className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand">
                Manage zones
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {delivery ? (
            <>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-[20px] border border-line bg-white px-4 py-3.5">
                  <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Delivery zones</p>
                  <p className="mt-1 text-lg leading-none font-extrabold text-ink">{delivery.zones.length}</p>
                  <p className="mt-1 text-[10.5px] font-medium text-muted">Standard &amp; express prices</p>
                </div>
                <div className="rounded-[20px] border border-line bg-white px-4 py-3.5">
                  <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Handling time</p>
                  <p className="mt-1 truncate text-[12px] font-extrabold text-ink">{delivery.handlingTime}</p>
                  <p className="mt-1 text-[10.5px] font-medium text-muted">Applies to new orders</p>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-[20px] border border-line bg-white px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Pickup point</p>
                    <p className="mt-1 truncate text-[12px] font-extrabold text-ink">{delivery.pickupEnabled ? "Enabled" : "Off"}</p>
                    <p className="mt-1 truncate text-[10.5px] font-medium text-muted">{delivery.pickupReady}</p>
                  </div>
                  <Toggle checked={delivery.pickupEnabled} onChange={(v) => updateDelivery({ pickupEnabled: v })} label="Pickup point" />
                </div>
              </div>

              <div className="mt-4 border-t border-line pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">Shipping zones · {delivery.zones.length}</p>
                  <span className="text-[10px] font-semibold text-muted">Standard &amp; express fees by zone</span>
                </div>
                <div className="mt-2.5 divide-y divide-line overflow-hidden rounded-[22px] border border-line bg-white">
                  {delivery.zones.map((zone) => {
                    const activeRates = zone.rates.filter((r) => r.enabled);
                    return (
                      <Link key={zone.id} href="/admin/settings?tab=delivery" className="group flex flex-wrap items-center gap-3 px-4 py-3.5 transition-colors duration-200 hover:bg-paper/60 sm:flex-nowrap">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-extrabold text-ink">{zone.name}</p>
                          <p className="mt-0.5 truncate text-[10px] font-medium text-muted">{zone.regions}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                          {activeRates.length === 0 ? (
                            <span className="rounded-full bg-mist px-2.5 py-1 text-[9.5px] font-extrabold text-muted">No active rates</span>
                          ) : (
                            activeRates.slice(0, 3).map((r) => (
                              <span key={r.id} className="rounded-full bg-paper px-2.5 py-1 text-[9.5px] font-extrabold whitespace-nowrap text-ink-soft">
                                {r.type === "free" ? `Free over $${r.minOrder}` : r.type === "pickup" ? "Pickup · Free" : `${r.name.replace(" delivery", "").replace(" rate", "").replace(/^Standard.*/, "Standard").replace(/^Express.*/, "Express")} · $${r.price}`}
                              </span>
                            ))
                          )}
                          {activeRates.length > 3 ? (
                            <span className="rounded-full bg-lilac px-2.5 py-1 text-[9.5px] font-extrabold text-brand-deep">+{activeRates.length - 3}</span>
                          ) : null}
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-muted transition-colors duration-200 group-hover:text-brand" />
                      </Link>
                    );
                  })}
                </div>
              </div>
              <p className="mt-3.5 flex items-start gap-2 rounded-xl bg-paper px-3 py-2.5 text-[10.5px] leading-relaxed font-medium text-muted">
                <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                Changes apply to the bag and checkout immediately in this demo. Open Settings → Delivery &amp; zones for regional rates, ETAs and pickup details.
              </p>
            </>
          ) : (
            <div className="mt-4 h-44 animate-pulse rounded-2xl bg-paper" />
          )}
        </AdminCard>

          <AdminCard className="min-w-0 xl:col-span-5">
            <SectionHeading
              title="Low stock alerts"
              subtitle={`${lowStock.length} products need attention`}
              action={
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-peach text-orange-600">
                  <CircleAlert className="h-3.5 w-3.5" />
                </span>
              }
            />
            <div className="mt-4 space-y-2">
              {lowStock.slice(0, 4).map((product) => (
                <div key={product.id} className="flex items-center gap-3 rounded-2xl bg-paper px-3 py-2.5">
                  <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-white">
                    <Image src={product.image} alt="" fill sizes="36px" className="object-cover" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-extrabold text-ink">{product.name}</p>
                    <p className="text-[10px] font-semibold text-muted">{product.category}</p>
                  </div>
                  <span
                    className={cn(
                      "pill",
                      product.stock <= 5 ? "bg-rose text-rose-600" : "bg-peach text-orange-700",
                    )}
                  >
                    {product.stock} left
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                pushToast("Purchase order drafted", `${lowStock.length} low-stock items added to a restock draft.`, "success")
              }
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-line py-2.5 text-[11.5px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand"
            >
              <Package className="h-4 w-4" />
              Draft restock order
            </button>
          </AdminCard>
      </div>

      {/* Customers + activity */}
      <div className="hidden gap-5 lg:grid lg:grid-cols-2">
        <AdminCard>
          <SectionHeading
            title="Top customers"
            subtitle="Highest lifetime value this year"
            action={
              <Link href="/admin/customers" className="text-[11px] font-extrabold text-brand hover:text-brand-deep">
                All customers
              </Link>
            }
          />
          <div className="mt-4 space-y-2.5">
            {topCustomers.map((customer) => (
              <div key={customer.id} className="flex items-center gap-3 rounded-2xl bg-paper px-3.5 py-3">
                <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-white">
                  <Image src={customer.avatar} alt="" fill sizes="40px" className="object-cover" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-ink">{customer.name}</p>
                  <p className="truncate text-[10.5px] font-medium text-muted">
                    {customer.orders} orders · {customer.location}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-extrabold text-ink">{money(customer.spent)}</p>
                  <p className="mt-0.5 flex items-center justify-end gap-0.5 text-[10px] font-bold text-[#d9932b]">
                    <Star className="h-3 w-3 fill-[#f5b82e] text-[#f5b82e]" />
                    {customer.segment}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </AdminCard>

        <AdminCard>
          <SectionHeading
            title="Activity"
            subtitle="Everything happening in your store"
            action={
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-emerald-700">
                <span className="relative flex h-2 w-2">
                  <span className="animate-soft-pulse absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                Live
              </span>
            }
          />
          <div className="mt-4 space-y-1">
            {ACTIVITIES.map((activity, index) => (
              <div key={activity.id} className="flex items-start gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-paper">
                <div className="relative">
                  {activity.avatar ? (
                    <span className="relative block h-9 w-9 overflow-hidden rounded-full bg-mist">
                      <Image src={activity.avatar} alt="" fill sizes="36px" className="object-cover" />
                    </span>
                  ) : (
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lilac text-brand">
                      <Sparkles className="h-4 w-4" />
                    </span>
                  )}
                  {index < ACTIVITIES.length - 1 ? (
                    <span className="absolute top-10 left-1/2 h-[calc(100%-20px)] w-px -translate-x-1/2 bg-line" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-ink">{activity.title}</p>
                  <p className="mt-0.5 truncate text-[11px] font-medium text-muted">{activity.detail}</p>
                </div>
                <span className="shrink-0 pt-0.5 text-[10px] font-semibold text-muted">{activity.time}</span>
              </div>
            ))}
          </div>
        </AdminCard>
      </div>

      <p className="pb-2 text-center text-[10.5px] font-medium text-muted">
        Demo workspace · Showing sample data for {compactNumber(8942)} customers and {compactNumber(1284)} orders.
      </p>
    </div>
  );
}
