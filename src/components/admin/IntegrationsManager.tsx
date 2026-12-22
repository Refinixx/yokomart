"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronRight,
  Clock,
  CreditCard,
  ExternalLink,
  Eye,
  Globe,
  LayoutGrid,
  Megaphone,
  Package,
  Palette,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Tag,
  TrendingUp,
  Truck,
  Users,
  Zap,
} from "lucide-react";
import { AdminCard, SectionHeading } from "@/components/admin/ui";
import StorefrontCustomizer from "@/components/admin/StorefrontCustomizer";
import { isThemeWordmark } from "@/components/brand/Logo";
import { useStore } from "@/components/providers/StoreProvider";
import { ADMIN_CUSTOMERS, ADMIN_ORDERS } from "@/lib/admin-data";
import { PRODUCTS, PRODUCT_MAP } from "@/lib/products";
import { NG_ZONES } from "@/lib/nigeria";
import { PLAN_PRICING, planPrice, useVendorStore } from "@/lib/vendor-store";
import { useSettings } from "@/lib/settings";
import { useCurrency } from "@/lib/use-currency";

type StoreTab = "overview" | "design" | "catalog" | "orders" | "growth";

const TABS: { id: StoreTab; label: string; hint: string; icon: typeof Store }[] = [
  { id: "overview", label: "Overview", hint: "Health & performance", icon: BarChart3 },
  { id: "design", label: "Storefront", hint: "Header, footer & logo", icon: Palette },
  { id: "catalog", label: "Catalog", hint: "Products & stock", icon: Package },
  { id: "orders", label: "Orders & delivery", hint: "Fulfilment & zones", icon: Truck },
  { id: "growth", label: "Growth", hint: "Campaigns & SEO", icon: Megaphone },
];

const STORE_FEATURES = [
  { title: "Catalog & inventory", copy: "Simple and variable products, collections, tags, SKUs and stock levels stay live on your storefront.", icon: Package, tone: "bg-lilac text-brand-deep" },
  { title: "Checkout & payments", copy: "YokaPay handles cards, wallets, promo codes, tax and Nigeria INEC zone delivery in one flow.", icon: CreditCard, tone: "bg-sky text-blue-700" },
  { title: "Orders & fulfilment", copy: "Every order lands in Orders with live status updates customers can track from their account.", icon: Truck, tone: "bg-peach text-orange-700" },
  { title: "Customers & accounts", copy: "Shoppers manage orders, favourites, details and support without leaving their account.", icon: Users, tone: "bg-mint text-emerald-700" },
  { title: "Analytics & profit", copy: "Revenue, vendor prices, store profit and brand-owned performance are recorded automatically.", icon: BarChart3, tone: "bg-rose text-rose-600" },
  { title: "Storefront customizer", copy: "Switch header, footer, mobile and home elements on or off, upload your logo and apply it live.", icon: Palette, tone: "bg-butter text-ink" },
];

const SPARK_BARS = [42, 58, 51, 66, 60, 74, 68, 82, 77, 91, 86, 97];

const CAMPAIGNS = [
  { title: "Welcome offer", code: "WELCOME15", copy: "15% off the first order for new shoppers.", stat: "18% conversion", tone: "bg-lilac text-brand-deep", active: true },
  { title: "Yoka Club", code: "MEMBERS", copy: "Early access, member pricing and free returns.", stat: "12k+ members", tone: "bg-mint text-emerald-700", active: true },
  { title: "Win-back campaign", code: "MISS YOU", copy: "Bring back shoppers who haven't ordered in 60 days.", stat: "Draft", tone: "bg-peach text-orange-700", active: false },
];

export default function IntegrationsManager() {
  const { pushToast } = useStore();
  useCurrency();
  const [tab, setTab] = useState<StoreTab>("overview");
  const vendor = useVendorStore();
  const settings = useSettings();
  const hasStore = Boolean(vendor.launchedAt);
  const storeName = hasStore ? vendor.name : settings.store.name || "YokaMart Store";
  const storeHandle = hasStore ? vendor.handle : "yokamart";
  const storeAccent = hasStore ? vendor.accent : settings.ui.accent;
  const storeLogo = hasStore && vendor.logoUrl && !isThemeWordmark(vendor.logoUrl) ? vendor.logoUrl : "";
  const liveProducts = hasStore ? vendor.products.map((id) => PRODUCT_MAP[id]).filter(Boolean) : PRODUCTS;
  const featuredProducts = (liveProducts.length > 0 ? liveProducts : PRODUCTS).slice(0, 6);
  const storeOrders = ADMIN_ORDERS.slice(0, 4);
  const checkoutOrders = hasStore ? Math.max(1, Math.round(liveProducts.length * 1.8)) : ADMIN_ORDERS.length;
  const storeCustomers = hasStore ? Math.max(4, Math.round(liveProducts.length * 1.3)) : ADMIN_CUSTOMERS.length;

  const stats = [
    { label: "Products live", value: String(liveProducts.length), icon: Package, tone: "bg-lilac text-brand-deep" },
    { label: "Orders tracked", value: String(checkoutOrders), icon: ShoppingBag, tone: "bg-sky text-blue-700" },
    { label: "Customers", value: String(storeCustomers), icon: Users, tone: "bg-mint text-emerald-700" },
    { label: "Storefront", value: "Native", icon: Store, tone: "bg-peach text-orange-700" },
  ];

  const health = [
    { label: "Store created", copy: hasStore ? `${storeName} is launched` : "Use Store builder to launch your store", done: hasStore },
    { label: "Custom logo", copy: storeLogo ? "Your logo is in the header & footer" : "Upload a logo in Storefront → Brand", done: Boolean(storeLogo) },
    { label: "Products published", copy: `${liveProducts.length} products visible to shoppers`, done: liveProducts.length > 0 },
    { label: "Payments enabled", copy: hasStore ? `${vendor.payments.length} methods at checkout` : "Cards, wallets & bank transfer", done: true },
    { label: "Delivery configured", copy: hasStore ? (vendor.deliveryMode === "network" ? "YokaMart zones · 36 states + FCT" : "Own dispatch") : "6 INEC zones + pickup", done: true },
  ];
  const healthDone = health.filter((item) => item.done).length;

  const statusTone = (status: string) =>
    status === "Delivered"
      ? "bg-mint text-emerald-700"
      : status === "Shipped"
        ? "bg-sky text-blue-700"
        : status === "Cancelled"
          ? "bg-rose text-rose-600"
          : "bg-peach text-orange-700";

  const deliveryStats = [
    { label: "Processing", count: ADMIN_ORDERS.filter((o) => o.status === "Processing").length, tone: "bg-peach text-orange-700" },
    { label: "Shipped", count: ADMIN_ORDERS.filter((o) => o.status === "Shipped").length, tone: "bg-sky text-blue-700" },
    { label: "Delivered", count: ADMIN_ORDERS.filter((o) => o.status === "Delivered").length, tone: "bg-mint text-emerald-700" },
    { label: "Avg. delivery", count: "1–3d", tone: "bg-lilac text-brand-deep" },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow-pill">Yoka Store · Native commerce</span>
          <h1 className="mt-2 text-[28px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">Yoka Store</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed font-medium text-muted">
            Your complete commerce workspace — brand it, customise header &amp; footer, manage products, delivery and growth from one premium dashboard.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={hasStore ? "/admin/create-store" : "/admin/register-store"}
            className="btn-solid inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold text-white transition hover:brightness-105"
          >
            <Sparkles className="h-4 w-4" />
            {hasStore ? "Store builder" : "Create my store"}
          </Link>
          <button
            type="button"
            onClick={() => setTab("design")}
            className="inline-flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5 text-xs font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand"
          >
            <Palette className="h-4 w-4" />
            Customize storefront
          </button>
          <Link
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5 text-xs font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand"
          >
            Visit storefront
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Store hero */}
      <section className="gradient-brand-soft relative overflow-hidden rounded-[28px] border border-white/80 p-5 md:p-6">
        <div className="pointer-events-none absolute -top-16 -right-10 h-44 w-44 rounded-full border border-brand/10" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-white/40 blur-2xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[20px] border-2 border-white bg-white shadow-sm">
              {storeLogo ? (
                <Image src={storeLogo} alt={`${storeName} logo`} width={44} height={44} unoptimized className="h-9 w-9 object-contain" />
              ) : (
                <Store className="h-6 w-6 text-brand" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-[20px] leading-tight font-extrabold tracking-[-0.025em] text-ink md:text-[22px]">{storeName}</h2>
                <span className="pill bg-mint !px-2.5 !py-1 !text-[10px] text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {hasStore ? "Live · Native" : "Demo · Native"}
                </span>
              </div>
              <p className="mt-1 break-all text-[12px] font-bold text-brand-deep">yokamart.com/store/{storeHandle}</p>
              <p className="mt-2 max-w-2xl text-[12px] leading-relaxed font-medium text-ink-soft/75">
                {hasStore
                  ? vendor.description
                  : "Yoka Store is built in — no third-party setup, API keys or sync delays. Every product you publish and every setting you save applies straight to your storefront."}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-extrabold text-ink-soft">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: `var(--ui-brand)` }} />
                  Accent · {storeAccent}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-extrabold text-ink-soft">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  {hasStore ? `${PLAN_PRICING[vendor.plan].name} · ${planPrice(vendor.plan, vendor.billingCycle).amountLabel}${vendor.billingCycle === "yearly" ? "/yr" : "/mo"}` : "No setup required"}
                </span>
              </div>
            </div>
          </div>
          <Link
            href={hasStore ? "/admin/create-store" : "/admin/register-store"}
            className="inline-flex items-center gap-2 rounded-2xl border border-white/80 bg-white/80 px-4 py-2.5 text-[11.5px] font-extrabold text-ink backdrop-blur transition hover:border-brand/30 hover:text-brand"
          >
            <Sparkles className="h-4 w-4 text-brand" />
            {hasStore ? "Rebuild / edit store" : "Create my store"}
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="relative mt-5 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-2xl border border-white/70 bg-white/80 px-4 py-3 backdrop-blur">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">{stat.label}</p>
                  <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${stat.tone}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="mt-1 text-xl leading-tight font-extrabold tracking-[-0.03em] text-ink">{stat.value}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workspace tabs */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-[24px] border border-line bg-white p-2">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-pressed={active}
              className={
                active
                  ? "gradient-brand flex min-w-[150px] flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-white"
                  : "flex min-w-[150px] flex-1 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-ink-soft transition-colors duration-200 hover:bg-paper hover:text-ink"
              }
            >
              <span className={active ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white" : "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-paper text-brand-deep"}>
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-extrabold">{item.label}</span>
                <span className={active ? "hidden truncate text-[9.5px] font-semibold text-white/65 lg:block" : "hidden truncate text-[9.5px] font-semibold text-muted lg:block"}>{item.hint}</span>
              </span>
            </button>
          );
        })}
      </div>

      {tab === "design" ? <StorefrontCustomizer /> : null}

      {tab === "overview" ? (
        <>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] xl:items-start">
            <AdminCard className="min-w-0">
              <SectionHeading
                title="Store performance"
                subtitle="Last 30 days · demo storefront analytics"
                action={<span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1.5 text-[10.5px] font-extrabold text-emerald-700"><TrendingUp className="h-3.5 w-3.5" />+12.8% vs last month</span>}
              />
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {[
                  { label: "Store visits", value: hasStore ? "8,420" : "18,240", delta: "+14.2%" },
                  { label: "Conversion", value: hasStore ? "3.12%" : "3.84%", delta: "+0.6%" },
                  { label: "Net revenue", value: hasStore ? "$12,480" : "$59,310", delta: "+12.8%" },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-[20px] border border-line bg-paper/40 px-4 py-3.5">
                    <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">{kpi.label}</p>
                    <p className="mt-1 text-[22px] leading-none font-extrabold tracking-[-0.03em] text-ink">{kpi.value}</p>
                    <p className="mt-1 text-[10px] font-extrabold text-emerald-600">{kpi.delta}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-[22px] border border-line bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-extrabold text-ink">Weekly order rhythm</p>
                  <span className="rounded-full bg-paper px-2.5 py-1 text-[9.5px] font-extrabold text-muted">12 weeks</span>
                </div>
                <div className="mt-4 flex h-28 items-end gap-1.5">
                  {SPARK_BARS.map((height, index) => (
                    <span key={index} className="flex h-full flex-1 items-end">
                      <span
                        className={`block w-full rounded-t-md transition-colors duration-200 ${index === SPARK_BARS.length - 1 ? "gradient-brand" : index > 7 ? "bg-brand/45" : "bg-lilac"}`}
                        style={{ height: `${height}%` }}
                      />
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between text-[9.5px] font-semibold text-muted">
                  <span>8 weeks ago</span>
                  <span>This week</span>
                </div>
              </div>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {[
                  { label: "Store visits", value: hasStore ? "8,420" : "18,240", step: "100%", tone: "bg-lilac" },
                  { label: "Added to bag", value: hasStore ? "642" : "2,340", step: "12.8%", tone: "bg-brand/50" },
                  { label: "Purchased", value: hasStore ? "263" : "700", step: "3.84%", tone: "gradient-brand" },
                ].map((item) => (
                  <div key={item.label} className="rounded-[18px] border border-line bg-white px-3.5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[9.5px] font-extrabold tracking-[0.1em] text-muted uppercase">{item.label}</p>
                      <span className="text-[9.5px] font-extrabold text-brand-deep">{item.step}</span>
                    </div>
                    <p className="mt-1 text-[18px] leading-none font-extrabold tracking-[-0.03em] text-ink">{item.value}</p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper"><span className={`block h-full rounded-full ${item.tone}`} style={{ width: item.step }} /></div>
                  </div>
                ))}
              </div>
              <div className="mt-4">
                <p className="text-[10px] font-extrabold tracking-[0.12em] text-muted uppercase">Quick actions</p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {[
                    { label: "Customize storefront", href: null, onClick: () => setTab("design"), icon: Palette, tone: "bg-lilac text-brand-deep" },
                    { label: "Add new product", href: "/admin/products?new=1", icon: Plus, tone: "bg-sky text-blue-700" },
                    { label: "Manage delivery", href: "/admin/settings?tab=delivery", icon: Truck, tone: "bg-peach text-orange-700" },
                    { label: hasStore ? "Open store builder" : "Create my store", href: hasStore ? "/admin/create-store" : "/admin/register-store", icon: Sparkles, tone: "bg-mint text-emerald-700" },
                  ].map((action) => {
                    const Icon = action.icon;
                    const inner = (
                      <>
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${action.tone}`}><Icon className="h-4 w-4" /></span>
                        <span className="min-w-0 flex-1 text-[11px] leading-snug font-extrabold text-ink">{action.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted" />
                      </>
                    );
                    return action.href ? (
                      <Link key={action.label} href={action.href} className="flex items-center gap-2.5 rounded-2xl border border-line bg-white p-2.5 transition hover:border-brand/30 hover:bg-paper/40">
                        {inner}
                      </Link>
                    ) : (
                      <button key={action.label} type="button" onClick={action.onClick} className="flex items-center gap-2.5 rounded-2xl border border-line bg-white p-2.5 text-left transition hover:border-brand/30 hover:bg-paper/40">
                        {inner}
                      </button>
                    );
                  })}
                </div>
              </div>
            </AdminCard>

            <div className="min-w-0 space-y-5">
              <AdminCard>
                <SectionHeading
                  title="Store health"
                  subtitle={`${healthDone} of ${health.length} checks complete`}
                  action={<span className="flex h-8 min-w-8 items-center justify-center rounded-full gradient-brand px-2 text-[10px] font-extrabold text-white">{Math.round((healthDone / health.length) * 100)}%</span>}
                />
                <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-paper">
                  <span className="gradient-brand block h-full rounded-full transition-[width] duration-500" style={{ width: `${(healthDone / health.length) * 100}%` }} />
                </div>
                <div className="mt-4 space-y-3">
                  {health.map((item) => (
                    <div key={item.label} className="flex items-start gap-2.5">
                      <span className={item.done ? "mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white" : "mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border border-line bg-paper text-transparent"}>
                        <Check className="h-2.5 w-2.5" strokeWidth={3.6} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11.5px] font-extrabold text-ink">{item.label}</p>
                        <p className="mt-0.5 text-[10px] leading-snug font-medium text-muted">{item.copy}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </AdminCard>

              <AdminCard>
                <SectionHeading
                  title="Recent orders"
                  subtitle="Latest storefront purchases"
                  action={<Link href="/admin/orders" className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-brand transition hover:text-brand-deep">View all <ArrowUpRight className="h-3 w-3" /></Link>}
                />
                <div className="mt-3 divide-y divide-line">
                  {storeOrders.map((order) => (
                    <div key={order.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                      <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-mist">
                        <Image src={order.avatar || "/avatars/1.jpg"} alt="" fill sizes="32px" className="object-cover" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-extrabold text-ink">{order.customer}</p>
                        <p className="truncate text-[9.5px] font-semibold text-muted">#{order.id} · {order.items.reduce((sum, item) => sum + item.qty, 0)} items</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] font-extrabold text-ink">${order.total.toFixed(2)}</p>
                        <span className={`mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[8.5px] font-extrabold ${statusTone(order.status)}`}>{order.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </AdminCard>
            </div>
          </div>

          <AdminCard>
            <SectionHeading
              title="Everything handled natively"
              subtitle="One channel, one source of truth — no external sync needed."
              action={<span className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-[11px] font-extrabold text-ink-soft"><Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={3} />Yoka Store only</span>}
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {STORE_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title} className="rounded-[22px] border border-line bg-paper/40 p-4 transition-colors duration-200 hover:border-brand/20 hover:bg-white">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${feature.tone}`}><Icon className="h-[17px] w-[17px]" /></span>
                    <p className="mt-3 text-[12.5px] font-extrabold text-ink">{feature.title}</p>
                    <p className="mt-1 text-[11px] leading-relaxed font-medium text-muted">{feature.copy}</p>
                  </div>
                );
              })}
            </div>
          </AdminCard>
        </>
      ) : null}

      {tab === "catalog" ? (
        <>
          <AdminCard>
            <SectionHeading
              title="Store catalog"
              subtitle={`${liveProducts.length} products live on your storefront`}
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <Link href="/admin/products?new=1" className="btn-solid inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[10.5px] font-extrabold text-white"><Plus className="h-3.5 w-3.5" />Add product</Link>
                  <Link href="/admin/products" className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[10.5px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand"><Package className="h-3.5 w-3.5" />Product manager</Link>
                </div>
              }
            />
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Total products", value: String(liveProducts.length), icon: Package, tone: "bg-lilac text-brand-deep" },
                { label: "In stock", value: String(liveProducts.filter((p) => p.stock > 0).length), icon: Check, tone: "bg-mint text-emerald-700" },
                { label: "Categories", value: String(new Set(liveProducts.map((p) => p.category)).size), icon: LayoutGrid, tone: "bg-sky text-blue-700" },
                { label: "Avg. rating", value: (liveProducts.reduce((sum, p) => sum + p.rating, 0) / Math.max(1, liveProducts.length)).toFixed(1), icon: Star, tone: "bg-peach text-orange-700" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-center gap-3 rounded-[20px] border border-line bg-paper/40 px-4 py-3.5">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.tone}`}><Icon className="h-4 w-4" /></span>
                    <div>
                      <p className="text-[9.5px] font-extrabold tracking-[0.1em] text-muted uppercase">{item.label}</p>
                      <p className="mt-0.5 text-lg leading-none font-extrabold tracking-[-0.03em] text-ink">{item.value}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {featuredProducts.map((product) => (
                <div key={product.id} className="flex items-center gap-3 rounded-[20px] border border-line bg-white p-3">
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-mist">
                    <Image src={product.image} alt={product.name} fill sizes="56px" className="object-cover" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-extrabold text-ink">{product.name}</p>
                    <p className="mt-0.5 truncate text-[9.5px] font-semibold text-muted">{product.brand} · {product.category}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-[11px] font-extrabold text-ink">${product.price.toFixed(2)}</span>
                      <span className={product.stock <= 9 ? "rounded-full bg-peach px-2 py-0.5 text-[8.5px] font-extrabold text-orange-700" : "rounded-full bg-mint px-2 py-0.5 text-[8.5px] font-extrabold text-emerald-700"}>
                        {product.stock} in stock
                      </span>
                    </div>
                  </div>
                  <Link href="/admin/products" aria-label={`Edit ${product.name}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-white text-muted transition hover:border-brand/30 hover:text-brand">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </AdminCard>

          <div className="grid gap-4 md:grid-cols-2">
            <AdminCard>
              <SectionHeading title="Inventory health" subtitle="Stock cover across your live products" />
              <div className="mt-4 space-y-3">
                {[
                  { label: "Healthy stock (10+)", count: liveProducts.filter((p) => p.stock >= 10).length, tone: "bg-emerald-500" },
                  { label: "Running low (5–9)", count: liveProducts.filter((p) => p.stock >= 5 && p.stock < 10).length, tone: "bg-orange-400" },
                  { label: "Almost gone (<5)", count: liveProducts.filter((p) => p.stock > 0 && p.stock < 5).length, tone: "bg-rose-500" },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex items-center justify-between text-[10.5px] font-bold text-ink-soft"><span>{row.label}</span><span>{row.count}</span></div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper"><span className={`block h-full rounded-full ${row.tone}`} style={{ width: `${(row.count / Math.max(1, liveProducts.length)) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </AdminCard>
            <AdminCard>
              <SectionHeading title="Collections & merchandising" subtitle="Ready-made ways to group your catalog" />
              <div className="mt-4 flex flex-wrap gap-2">
                {["New arrivals", "Best sellers", "The Desk Edit", "Easy Layers", "Home & Ritual", "Gifts under $100", "Yoka Custom Merch"].map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper/50 px-3 py-1.5 text-[10.5px] font-extrabold text-ink-soft">
                    <Tag className="h-3 w-3 text-brand" />{tag}
                  </span>
                ))}
              </div>
              <p className="mt-4 rounded-2xl bg-paper px-4 py-3 text-[10.5px] leading-relaxed font-medium text-muted">
                Collections and product tags are managed on each product in the Product manager. They appear automatically on your storefront filters and home collections.
              </p>
            </AdminCard>
          </div>
        </>
      ) : null}

      {tab === "orders" ? (
        <>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
            <AdminCard className="min-w-0">
              <SectionHeading
                title="Orders & fulfilment"
                subtitle="Everything moving through your Yoka Store"
                action={<Link href="/admin/orders" className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[10.5px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand">Open orders <ArrowUpRight className="h-3.5 w-3.5" /></Link>}
              />
              <div className="mt-4 grid gap-2.5 sm:grid-cols-4">
                {deliveryStats.map((item) => (
                  <div key={item.label} className="rounded-[18px] border border-line bg-paper/40 px-3.5 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[9px] font-extrabold ${item.tone}`}>{item.label}</span>
                    <p className="mt-2 text-xl leading-none font-extrabold tracking-[-0.03em] text-ink">{item.count}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 overflow-hidden rounded-[20px] border border-line">
                <div className="hidden grid-cols-[1.2fr_0.7fr_0.6fr_0.7fr] gap-2 bg-paper/70 px-4 py-2.5 text-[9px] font-extrabold tracking-[0.12em] text-muted uppercase sm:grid">
                  <span>Order</span><span>Customer</span><span>Total</span><span>Status</span>
                </div>
                <div className="divide-y divide-line">
                  {ADMIN_ORDERS.slice(0, 5).map((order) => (
                    <Link key={order.id} href="/admin/orders" className="grid grid-cols-[1fr_auto] items-center gap-2 px-4 py-3 transition-colors duration-200 hover:bg-paper/40 sm:grid-cols-[1.2fr_0.7fr_0.6fr_0.7fr]">
                      <span className="min-w-0">
                        <span className="block truncate text-[11.5px] font-extrabold text-ink">#{order.id}</span>
                        <span className="block truncate text-[9.5px] font-semibold text-muted">{order.date} · {order.time}</span>
                      </span>
                      <span className="hidden truncate text-[10.5px] font-bold text-ink-soft sm:block">{order.customer}</span>
                      <span className="text-right text-[11.5px] font-extrabold text-ink sm:text-left">${order.total.toFixed(2)}</span>
                      <span className="hidden sm:block"><span className={`inline-flex rounded-full px-2 py-1 text-[9px] font-extrabold ${statusTone(order.status)}`}>{order.status}</span></span>
                    </Link>
                  ))}
                </div>
              </div>
            </AdminCard>

            <div className="min-w-0 space-y-4">
              <AdminCard>
                <SectionHeading title="Delivery setup" subtitle="Live on your storefront checkout" action={<Link href="/admin/settings?tab=delivery" className="text-[10.5px] font-extrabold text-brand transition hover:text-brand-deep">Edit rates</Link>} />
                <div className="mt-4 space-y-2.5">
                  {[
                    { icon: Truck, title: hasStore && vendor.deliveryMode === "own" ? "Own dispatch" : "YokaMart delivery network", copy: hasStore && vendor.deliveryMode === "own" ? "You arrange local dispatch for each order." : "Standard & express fees by Nigeria INEC zone.", tone: "bg-sky text-blue-700" },
                    { icon: Clock, title: hasStore ? vendor.handlingTime : "Same day — order before 2pm WAT", copy: "Handling time shown at checkout.", tone: "bg-lilac text-brand-deep" },
                    { icon: Store, title: hasStore && vendor.pickupEnabled ? "Pickup point enabled" : "Pickup hub · Victoria Island", copy: "Free collection for Lagos shoppers.", tone: "bg-mint text-emerald-700" },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="flex items-start gap-3 rounded-2xl bg-paper/50 px-3.5 py-3">
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${item.tone}`}><Icon className="h-3.5 w-3.5" /></span>
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-extrabold text-ink">{item.title}</p>
                          <p className="mt-0.5 text-[10px] leading-relaxed font-medium text-muted">{item.copy}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </AdminCard>
              <AdminCard>
                <SectionHeading title="Returns & policies" subtitle="Trust-building promises on your storefront" />
                <div className="mt-3.5 grid gap-2">
                  {["30-day free returns", "Tracking on every order", "Secure YokaPay checkout"].map((item) => (
                    <p key={item} className="flex items-center gap-2 text-[11px] font-bold text-ink-soft"><Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={3} />{item}</p>
                  ))}
                </div>
              </AdminCard>
            </div>
          </div>

          <AdminCard>
            <SectionHeading
              title="Shipping zones"
              subtitle="Base fees across all 36 states + FCT — editable in Settings → Delivery & zones"
              action={<Link href="/admin/settings?tab=delivery" className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-brand transition hover:text-brand-deep">Manage delivery prices <ArrowUpRight className="h-3 w-3" /></Link>}
            />
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {NG_ZONES.map((zone) => (
                <div key={zone.id} className="rounded-[20px] border border-line bg-paper/40 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11.5px] font-extrabold text-ink">{zone.name} zone</p>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-muted">{zone.short}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-white px-2.5 py-1 text-[9.5px] font-extrabold text-ink-soft">Standard ${zone.standardFee.toFixed(2)}</span>
                    <span className="rounded-full bg-white px-2.5 py-1 text-[9.5px] font-extrabold text-ink-soft">Express ${zone.expressFee.toFixed(2)}</span>
                  </div>
                  <p className="mt-2 text-[9.5px] font-medium text-muted">{zone.eta} standard · {zone.expressEta} express</p>
                </div>
              ))}
            </div>
          </AdminCard>
        </>
      ) : null}

      {tab === "growth" ? (
        <>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
            <AdminCard>
              <SectionHeading
                title="Campaigns & promotions"
                subtitle="Offers running across your Yoka Store"
                action={<button type="button" onClick={() => pushToast("Campaign builder", "Create a new offer from a template — coming to this demo soon.", "info")} className="btn-solid inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[10.5px] font-extrabold text-white"><Plus className="h-3.5 w-3.5" />New campaign</button>}
              />
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {CAMPAIGNS.map((campaign) => (
                  <div key={campaign.title} className="rounded-[22px] border border-line bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${campaign.tone}`}><Tag className="h-4 w-4" /></span>
                      <span className={campaign.active ? "rounded-full bg-mint px-2.5 py-1 text-[9px] font-extrabold text-emerald-700" : "rounded-full bg-paper px-2.5 py-1 text-[9px] font-extrabold text-muted"}>{campaign.active ? "Active" : "Draft"}</span>
                    </div>
                    <p className="mt-3 text-[12.5px] font-extrabold text-ink">{campaign.title}</p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed font-medium text-muted">{campaign.copy}</p>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                      <span className="rounded-md bg-paper px-2 py-1 text-[9.5px] font-extrabold tracking-[0.06em] text-ink-soft">{campaign.code}</span>
                      <span className="text-[9.5px] font-extrabold text-brand-deep">{campaign.stat}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-[20px] border border-dashed border-line bg-paper/40 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lilac text-brand-deep"><Zap className="h-4 w-4" /></span>
                  <div>
                    <p className="text-[12px] font-extrabold text-ink">Yoka Club members shop first</p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed font-medium text-muted">Members get early access to drops, member-only prices and free returns. Club signup lives in your footer — keep it on in the Storefront customizer.</p>
                  </div>
                </div>
              </div>
            </AdminCard>

            <AdminCard>
              <SectionHeading title="Store SEO preview" subtitle="How your store appears on Google" action={<button type="button" onClick={() => setTab("design")} className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-brand transition hover:text-brand-deep">Edit branding <ChevronRight className="h-3 w-3" /></button>} />
              <div className="mt-4 rounded-[20px] border border-line bg-white p-4">
                <p className="text-[9.5px] font-bold text-emerald-700">yokamart.com › store › {storeHandle}</p>
                <p className="mt-1 text-[14px] leading-snug font-extrabold text-[#1a0dab]">{storeName} — {hasStore ? vendor.tagline : "Good design. Good prices."}</p>
                <p className="mt-1 text-[10.5px] leading-relaxed font-medium text-muted">
                  {hasStore ? vendor.description : "Shop considered tech, audio, fashion and home essentials with delivery across all 36 states + FCT."}
                </p>
                <div className="mt-3 flex items-center gap-1.5 text-[9.5px] font-extrabold text-emerald-700">
                  <Star className="h-3 w-3 fill-[#f5b82e] text-[#f5b82e]" /> 4.9 · 12k+ shoppers
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {["Custom store name & tagline", "Mobile-friendly storefront", "Schema-ready product pages", "Fast local image loading"].map((item) => (
                  <p key={item} className="flex items-center gap-2 text-[10.5px] font-bold text-ink-soft"><Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={3} />{item}</p>
                ))}
              </div>
            </AdminCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <AdminCard>
              <SectionHeading title="Customer marketing" subtitle="Keep shoppers coming back to your store" />
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {[
                  { title: "Abandoned bag reminders", copy: "Nudge shoppers after 2 hours.", icon: ShoppingBag, tone: "bg-peach text-orange-700" },
                  { title: "New drop alerts", copy: "Email followers when you add products.", icon: Sparkles, tone: "bg-lilac text-brand-deep" },
                  { title: "VIP customers", copy: "Reward top spenders automatically.", icon: Star, tone: "bg-butter text-ink" },
                  { title: "Discount codes", copy: "Create promo codes from Settings.", icon: Tag, tone: "bg-mint text-emerald-700" },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="rounded-[20px] border border-line bg-paper/40 p-3.5">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${item.tone}`}><Icon className="h-3.5 w-3.5" /></span>
                      <p className="mt-2.5 text-[11.5px] font-extrabold text-ink">{item.title}</p>
                      <p className="mt-0.5 text-[10px] leading-relaxed font-medium text-muted">{item.copy}</p>
                    </div>
                  );
                })}
              </div>
            </AdminCard>

            <AdminCard>
              <SectionHeading
                title="More sales channels are coming later"
                subtitle="Your Yoka Store is the only sales channel live today."
                action={<span className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-[10px] font-extrabold text-muted"><Globe className="h-3.5 w-3.5" />Roadmap</span>}
              />
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {[
                  { name: "Shopify", copy: "Mirror catalog, inventory and orders.", logo: "/brands/shopify.svg" },
                  { name: "WooCommerce", copy: "Connect a WordPress store later.", logo: "/brands/woocommerce.svg" },
                ].map((item) => (
                  <div key={item.name} className="flex items-center gap-3 rounded-[20px] border border-dashed border-line bg-paper/40 p-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white opacity-70">
                      <Image src={item.logo} alt={`${item.name} logo`} width={24} height={24} unoptimized className="h-5 w-5 object-contain grayscale" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[11.5px] font-extrabold text-ink-soft">{item.name}<span className="rounded-full bg-paper px-2 py-0.5 text-[8.5px] font-extrabold uppercase text-muted">Soon</span></p>
                      <p className="mt-0.5 text-[10px] leading-relaxed font-medium text-muted">{item.copy}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3.5 flex items-start gap-2 rounded-[18px] bg-paper px-3.5 py-3 text-[10.5px] leading-relaxed font-medium text-muted">
                <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                Until then, Yoka Store is your only active channel — products, checkout, orders and customers are managed natively in Merchant Studio.
              </p>
            </AdminCard>
          </div>
        </>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-line bg-white/70 px-4 py-3.5">
        <p className="text-[10.5px] leading-relaxed font-medium text-muted">
          <span className="font-extrabold text-ink-soft">Workspace tip:</span> changes in Storefront, Product manager and Settings apply live on your storefront — no publish delay.
        </p>
        <button type="button" onClick={() => setTab("design")} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[10.5px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand">
          <LayoutGrid className="h-3.5 w-3.5" />
          Open storefront customizer
        </button>
      </div>
    </div>
  );
}
