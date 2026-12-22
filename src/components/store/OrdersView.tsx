"use client";

/* eslint-disable react-hooks/set-state-in-effect -- live order overrides are hydrated from localStorage after mount */

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  Headphones,
  MapPin,
  Package,
  Search,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import ProgressSteps from "@/components/store/ProgressSteps";
import { imageForColor } from "@/lib/products";
import { useCatalog } from "@/lib/store-catalog";
import { STORE_ORDERS, type StoreOrder, type StoreOrderStatus } from "@/lib/store-orders";
import { cn, money } from "@/lib/format";
import { useCurrency } from "@/lib/use-currency";
import { ORDER_STATUS_EVENT, loadOrderOverrides, type OrderOverride, type OrderOverrides } from "@/lib/order-status";

const STATUS_STYLES: Record<StoreOrderStatus, string> = {
  Processing: "bg-lilac text-brand-deep",
  "In transit": "bg-sky text-blue-700",
  Delivered: "bg-lilac text-brand-deep",
  Returned: "bg-peach text-orange-700",
  Cancelled: "bg-rose text-rose-600",
};

const TABS = ["All", "Processing", "In transit", "Delivered"] as const;
type Tab = (typeof TABS)[number];

function headlineFor(order: StoreOrder): string {
  if (order.status === "Processing") return "We're getting it ready";
  if (order.status === "In transit") return "It's on the way";
  if (order.status === "Delivered") return "Delivered with care";
  if (order.status === "Cancelled") return "Order cancelled";
  return "Return in progress";
}

function applyOverride(order: StoreOrder, override?: OrderOverride): StoreOrder {
  if (!override) return order;
  const total = order.steps.length;
  const doneCount =
    override.status === "Delivered"
      ? total
      : override.status === "Shipped"
        ? Math.max(1, total - 1)
        : override.status === "Processing"
          ? Math.min(2, total)
          : 2;
  const status: StoreOrderStatus =
    override.status === "Processing"
      ? "Processing"
      : override.status === "Shipped"
        ? "In transit"
        : override.status === "Delivered"
          ? "Delivered"
          : override.status === "Cancelled"
            ? "Cancelled"
            : "Returned";
  const eta =
    status === "Delivered"
      ? "Delivered — thank you for shopping with YokaMart"
      : status === "In transit"
        ? "On its way — arriving soon"
        : status === "Cancelled"
          ? "Order cancelled — any payment is refunded in full"
          : status === "Returned"
            ? "Return in progress — refund within 5 business days"
            : "Being prepared — updates live";
  const paymentStatus = override.payment ?? order.paymentStatus ?? "Paid";
  const payment =
    paymentStatus === "Refunded"
      ? "Refunded to original method"
      : paymentStatus === "Pending"
        ? "Payment pending"
        : order.payment;
  return {
    ...order,
    status,
    eta,
    paymentStatus,
    payment,
    steps: order.steps.map((step, index) => ({ ...step, done: index < doneCount })),
  };
}

export default function OrdersView() {
  useCurrency();
  const { pushToast, addToCart } = useStore();
  const { productMap } = useCatalog();
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(STORE_ORDERS[0].id);
  const detailRef = useRef<HTMLDivElement>(null);
  const [overrides, setOverrides] = useState<OrderOverrides>({});

  useEffect(() => {
    const sync = () => setOverrides(loadOrderOverrides());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(ORDER_STATUS_EVENT, sync as EventListener);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(ORDER_STATUS_EVENT, sync as EventListener);
    };
  }, []);

  const orders = useMemo(
    () => STORE_ORDERS.map((order) => applyOverride(order, overrides[order.id])),
    [overrides],
  );

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { All: orders.length };
    for (const order of orders) counts[order.status] = (counts[order.status] ?? 0) + 1;
    return counts;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (tab !== "All" && order.status !== tab) return false;
      if (!q) return true;
      const itemNames = order.items.map((item) => productMap[item.productId]?.name ?? "").join(" ");
      return `${order.id} ${order.status} ${order.tracking} ${itemNames}`.toLowerCase().includes(q);
    });
  }, [orders, tab, query]);

  const displayed = filtered.find((order) => order.id === selectedId) ?? filtered[0] ?? null;

  const selectTab = (next: Tab) => {
    setTab(next);
    const first = orders.find((order) => next === "All" || order.status === next);
    if (first) setSelectedId(first.id);
  };

  const selectOrder = (id: string) => {
    setSelectedId(id);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.setTimeout(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
    }
  };

  const copyTracking = async (tracking: string) => {
    try {
      await navigator.clipboard.writeText(tracking);
    } catch {
      // Clipboard access may be unavailable; still confirm the tracking number below.
    }
    pushToast("Tracking number copied", tracking, "success");
  };

  const buyAgain = (order: StoreOrder) => {
    order.items.forEach((item) =>
      addToCart(item.productId, item.qty, { color: item.color, size: item.size }),
    );
  };

  return (
    <div className="px-4 pt-5 pb-10 md:px-6 md:pt-7 xl:px-8">
      <section className="gradient-brand-soft relative overflow-hidden rounded-[30px] border border-white/80 p-6 md:p-8">
        <div className="absolute -top-16 -right-10 h-48 w-48 rounded-full border border-brand/10" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-xl">
            <span className="eyebrow-pill">Order tracking</span>
            <h1 className="mt-3 text-[32px] leading-[1.02] font-extrabold tracking-[-0.04em] text-ink md:text-[42px]">
              Your orders,{" "}
              <span className="font-serif font-normal text-brand italic">on their way.</span>
            </h1>
            <p className="mt-3 max-w-md text-[13px] leading-relaxed text-ink-soft md:text-sm">
              Track every parcel from our studio to your door — no sign-in needed. Changes made by the store appear
              here live.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              pushToast("We're here to help", "Email hello@yokomart.com or chat with us 8am–10pm ET.", "info")
            }
            className="inline-flex items-center gap-2 rounded-full border border-white bg-white/80 px-4 py-3 text-xs font-bold text-ink shadow-sm backdrop-blur transition hover:border-brand/30 hover:text-brand"
          >
            <Headphones className="h-4 w-4 text-brand" />
            Need a hand?
          </button>
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-start">
        <div ref={detailRef} className="scroll-mt-24 space-y-5">
          {displayed ? (
            <OrderDetail
              order={displayed}
              live={Boolean(overrides[displayed.id])}
              onCopy={() => copyTracking(displayed.tracking)}
              onBuyAgain={() => buyAgain(displayed)}
              onHelp={() =>
                pushToast("Help request started", `A specialist will look into order ${displayed.id} shortly.`, "info")
              }
            />
          ) : (
            <div className="flex flex-col items-center rounded-[28px] border border-dashed border-brand/25 bg-white px-6 py-14 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-lilac text-brand">
                <Search className="h-6 w-6" />
              </span>
              <h2 className="mt-4 text-lg font-extrabold text-ink">No orders match that search</h2>
              <p className="mt-1.5 max-w-sm text-sm text-muted">
                Try a different order number, product name or clear your filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  selectTab("All");
                }}
                className="btn-solid mt-4 rounded-full px-5 py-2.5 text-xs font-bold text-white"
              >
                Show all orders
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-line bg-white px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lilac text-brand">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[13px] font-extrabold text-ink">Need something else?</p>
                <p className="text-[11.5px] text-muted">New drops land every Thursday — Yoka Club members shop first.</p>
              </div>
            </div>
            <Link
              href="/shop?category=new"
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand"
            >
              Shop new in
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <aside className="rounded-[28px] border border-line bg-white p-4 shadow-[0_22px_50px_-38px_rgba(30,20,90,0.45)] lg:sticky lg:top-[100px]">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[15px] font-extrabold tracking-[-0.01em] text-ink">Order history</h2>
            <span className="text-[11px] font-bold text-muted">{STORE_ORDERS.length} orders</span>
          </div>

          <div className="mt-3 flex gap-1.5 overflow-x-auto px-0.5 pb-1 no-scrollbar">
            {TABS.map((item) => {
              const active = tab === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => selectTab(item)}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-2 text-[11px] font-bold transition",
                    active
                      ? "gradient-brand text-white shadow-[0_10px_20px_-14px_rgba(70,65,240,0.95)]"
                      : "border border-line bg-paper text-ink-soft hover:border-brand/30 hover:text-brand",
                  )}
                  aria-pressed={active}
                >
                  {item}
                  <span className={cn("ml-1.5 text-[10px]", active ? "text-white/75" : "text-muted")}>
                    {tabCounts[item] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative mt-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search orders or products"
              aria-label="Search orders"
              className="field !py-2.5 !pl-9 text-xs"
            />
          </div>

          <div className="mt-3 space-y-2">
            {filtered.length === 0 ? (
              <p className="rounded-2xl bg-paper px-4 py-6 text-center text-xs font-semibold text-muted">
                No orders in this view.
              </p>
            ) : (
              filtered.map((order) => {
                const active = displayed?.id === order.id;
                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => selectOrder(order.id)}
                    className={cn(
                      "w-full rounded-[20px] border p-3.5 text-left transition",
                      active
                        ? "border-brand/40 bg-lilac/55 shadow-[0_14px_30px_-24px_rgba(70,60,230,0.7)]"
                        : "border-line bg-white hover:border-brand/25 hover:bg-paper",
                    )}
                    aria-pressed={active}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-ink">#{order.id}</span>
                      <span className={cn("pill", STATUS_STYLES[order.status])}>{order.status}</span>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <div className="flex -space-x-2">
                        {order.items.slice(0, 3).map((item) => {
                          const product = productMap[item.productId];
                          if (!product) return null;
                          return (
                            <span
                              key={item.productId}
                              className="relative h-8 w-8 overflow-hidden rounded-full border-2 border-white bg-mist"
                            >
                              <Image src={imageForColor(product, item.color)} alt="" fill sizes="32px" className="object-cover" />
                            </span>
                          );
                        })}
                      </div>
                      <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-muted">
                        {order.items
                          .map((item) => productMap[item.productId]?.name ?? "")
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                      <ChevronRight className={cn("h-4 w-4 shrink-0", active ? "text-brand" : "text-muted")} />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[11px]">
                      <span className="font-medium text-muted">{order.placed.split(",")[0]}</span>
                      <span className="font-extrabold text-ink">{money(order.total)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function OrderDetail({
  order,
  live,
  onCopy,
  onBuyAgain,
  onHelp,
}: {
  order: StoreOrder;
  live: boolean;
  onCopy: () => void;
  onBuyAgain: () => void;
  onHelp: () => void;
}) {
  const { productMap } = useCatalog();
  const activeIndex = order.steps.findIndex((step) => !step.done);
  const allDone = activeIndex === -1;
  const current = allDone ? order.steps.length - 1 : activeIndex;

  return (
    <article className="overflow-hidden rounded-[28px] border border-line bg-white shadow-[0_22px_50px_-40px_rgba(30,20,90,0.4)]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-5 md:p-6">
        <div>
          <p className="text-[10.5px] font-extrabold tracking-[0.16em] text-brand uppercase">
            Order #{order.id}
          </p>
          <h2 className="mt-1.5 text-[24px] leading-tight font-extrabold tracking-[-0.03em] text-ink md:text-[28px]">
            {headlineFor(order)}
          </h2>
          <p className="mt-1.5 text-xs font-medium text-muted">
            Placed {order.placed} · {order.carrier}
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <span className={cn("pill !px-3 !py-1.5 !text-[11px]", STATUS_STYLES[order.status])}>
            {order.status}
          </span>
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9.5px] font-extrabold", live ? "bg-lilac text-brand-deep" : "bg-paper text-muted")}>
            <span className="relative flex h-1.5 w-1.5">
              <span className={cn("absolute inline-flex h-full w-full rounded-full bg-brand-soft", live && "animate-soft-pulse")} />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand" />
            </span>
            {live ? "Live update from the store" : "Live tracking · no sign-in needed"}
          </span>
        </div>
      </div>

      <div className="p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-lilac/60 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-brand shadow-sm">
              <Truck className="h-[18px] w-[18px]" />
            </span>
            <div>
              <p className="text-[13px] font-extrabold text-ink">
                {order.status === "Delivered" ? "Delivered" : order.status === "Processing" ? "Arriving" : "Arriving soon"}
              </p>
              <p className="mt-0.5 text-[11.5px] font-semibold text-ink-soft/80">{order.eta}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[11px] font-extrabold text-ink shadow-sm transition hover:text-brand"
          >
            {order.tracking}
            <Copy className="h-3.5 w-3.5 text-muted" />
          </button>
        </div>

        {/* Tracker */}
        <div className="mt-6 rounded-[24px] border border-line bg-white px-2.5 py-5 sm:px-5">
          <ProgressSteps
            steps={order.steps.map((step) => ({ label: step.label, hint: step.date }))}
            current={current}
            allDone={allDone}
          />
        </div>

        {/* Items */}
        <div className="mt-6 border-t border-dashed border-line pt-5">
          <p className="text-[11px] font-extrabold tracking-[0.14em] text-muted uppercase">
            {order.items.reduce((sum, item) => sum + item.qty, 0)} items in this order
          </p>
          <div className="mt-3 space-y-3">
            {order.items.map((item) => {
              const product = productMap[item.productId];
              if (!product) return null;
              return (
                <div key={`${item.productId}-${item.color}-${item.size}`} className="flex items-center gap-3.5">
                  <Link
                    href={`/product/${product.slug}`}
                    className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-2xl bg-mist"
                  >
                    <Image src={imageForColor(product, item.color)} alt={product.name} fill sizes="68px" className="object-cover" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${product.slug}`}
                      className="block truncate text-[13.5px] font-extrabold text-ink transition hover:text-brand"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-0.5 truncate text-[11px] font-semibold text-muted">
                      {[item.color, item.size].filter(Boolean).join(" · ") || product.category}
                    </p>
                    <p className="mt-1 text-[11px] font-bold text-ink-soft">
                      Qty {item.qty} · {money(product.price)}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-ink">{money(product.price * item.qty)}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 space-y-1.5 rounded-2xl bg-paper p-4 text-xs">
            <div className="flex justify-between text-ink-soft">
              <span>Subtotal</span>
              <span className="font-bold text-ink">{money(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-ink-soft">
              <span>Delivery</span>
              <span className="font-bold text-ink">{order.delivery === 0 ? "Free" : money(order.delivery)}</span>
            </div>
            {order.discount > 0 ? (
              <div className="flex justify-between text-brand-deep">
                <span>Promo discount</span>
                <span className="font-bold">−{money(order.discount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-dashed border-line pt-2 text-sm font-extrabold text-ink">
              <span>Total</span>
              <span>{money(order.total)}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-line p-3.5">
            <p className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-[0.1em] text-muted uppercase">
              <MapPin className="h-3.5 w-3.5" /> Delivering to
            </p>
            <p className="mt-1.5 text-xs leading-relaxed font-semibold text-ink-soft">{order.address}</p>
          </div>
          <div className="rounded-2xl border border-line p-3.5">
            <p className="text-[10.5px] font-extrabold tracking-[0.1em] text-muted uppercase">Payment</p>
            <p className="mt-1.5 text-xs font-semibold text-ink-soft">{order.payment}</p>
            <p className={cn("mt-0.5 text-[11px] font-bold", order.paymentStatus === "Refunded" ? "text-rose-600" : order.paymentStatus === "Pending" ? "text-orange-600" : "text-brand-deep")}>
              {order.paymentStatus === "Refunded" ? "Refunded in full" : order.paymentStatus === "Pending" ? "Awaiting payment" : "Paid in full"}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onBuyAgain}
            className="btn-solid inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold text-white shadow-[0_16px_30px_-14px_rgba(70,60,230,0.85)] transition hover:brightness-105 active:scale-[0.99]"
          >
            <ShoppingBag className="h-4 w-4" />
            Buy these again
          </button>
          <button
            type="button"
            onClick={onHelp}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-line px-5 py-3.5 text-sm font-bold text-ink transition hover:border-brand/30 hover:text-brand"
          >
            Get help with this order
          </button>
        </div>
      </div>
    </article>
  );
}
