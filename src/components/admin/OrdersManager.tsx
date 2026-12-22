"use client";

/* eslint-disable react-hooks/set-state-in-effect -- saved customer-facing order statuses are hydrated after mount */

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock,
  Download,
  Mail,
  Package,
  Search,
  Truck,
  X,
} from "lucide-react";
import { ORDER_STATUS_STYLES } from "@/components/admin/AdminOverview";
import AdminSelect from "@/components/admin/AdminSelect";
import { AdminCard } from "@/components/admin/ui";
import { useStore } from "@/components/providers/StoreProvider";
import {
  ADMIN_ORDERS,
  ORDER_STATUSES,
  type AdminOrder,
  type OrderChannel,
  type OrderStatus,
} from "@/lib/admin-data";
import { PRODUCT_MAP } from "@/lib/products";
import { loadOrderOverrides, saveOrderOverride } from "@/lib/order-status";
import { currentTimeLabel, triggerEmail } from "@/lib/email-trigger";
import type { EmailTemplateId } from "@/lib/email/types";
import { cn, money } from "@/lib/format";

import { useCurrency } from "@/lib/use-currency";
type Tab = "All" | OrderStatus;

const TABS: Tab[] = ["All", "Processing", "Shipped", "Delivered", "Refunded"];
const CHANNELS: ("All" | OrderChannel)[] = ["All", "YokaMart", "Pop-up"];

const PAYMENT_STYLES: Record<AdminOrder["payment"], string> = {
  Paid: "bg-lilac text-brand-deep",
  Pending: "bg-peach text-orange-700",
  Refunded: "bg-mist text-muted",
};

const SUMMARY = [
  { label: "Orders today", value: "12", note: "+3 vs. yesterday", icon: Package, tone: "bg-lilac text-brand-deep" },
  { label: "Awaiting fulfilment", value: "3", note: "Ship before 2pm ET", icon: Clock, tone: "bg-peach text-orange-600" },
  { label: "In transit", value: "4", note: "1 arriving today", icon: Truck, tone: "bg-sky text-blue-700" },
  { label: "Refunded", value: "1", note: "$385.00 this week", icon: ArrowUpRight, tone: "bg-rose text-rose-600" },
];

function timelineFor(order: AdminOrder) {
  const shipped = order.status === "Shipped" || order.status === "Delivered" || order.status === "Refunded";
  const delivered = order.status === "Delivered";
  return [
    { label: "Order placed", detail: `${order.date} · ${order.time}`, done: true },
    { label: "Payment confirmed", detail: order.payment === "Refunded" ? "Refunded to original method" : "Payment captured", done: order.payment !== "Pending" },
    { label: "Packed & handed to courier", detail: shipped ? "Label printed · Yoka Express" : "Waiting for fulfilment", done: shipped },
    { label: "Delivered", detail: delivered ? "Signed for at destination" : "Not delivered yet", done: delivered },
  ];
}

function buildOrderVars(target: AdminOrder, origin: string) {
  const firstName = target.customer.split(/\s+/)[0] || "there";
  return {
    appUrl: origin,
    firstName,
    customerName: target.customer,
    email: target.email,
    orderNumber: target.id,
    orderId: target.id,
    orderDate: `${target.date} ${target.time}`,
    time: currentTimeLabel(),
    orderTotal: target.total,
    subtotal: target.total,
    discount: 0,
    tax: 0,
    shipping: 0,
    total: target.total,
    orderUrl: `${origin}/orders`,
    trackUrl: `${origin}/orders?tracking=${encodeURIComponent(target.id)}`,
    deliveryAddress: `${target.city}, ${target.country}`,
    deliveryMethod: target.shipping,
    paymentMethod: target.payment === "Refunded" ? "Original payment method" : target.payment === "Pending" ? "Payment pending" : "Paid online",
    trackingNumber: `YMX-${target.id.replace(/[^A-Z0-9]/gi, "")}`,
    carrier: "Yoka Express",
    courier: "Your Yoka Express courier",
    deliveryWindow: "Today, 4:00 – 6:00 PM WAT",
    signedBy: target.customer,
    cancelReason: "This order was cancelled by the store. Any payment made will be refunded in full.",
    refundAmount: target.total,
    refundMethod: "Original payment method",
    refundReference: `RF-${target.id}`,
    returnRma: `RMA-${target.id}`,
    returnBy: "30 days after delivery",
    items: target.items.map((item) => {
      const product = PRODUCT_MAP[item.productId];
      const unitPrice = product?.price ?? target.total / Math.max(1, target.items.length);
      return {
        productId: item.productId,
        name: product?.name ?? item.productId,
        meta: `Qty ${item.qty}`,
        quantity: item.qty,
        unitPrice,
      };
    }),
  };
}

export default function OrdersManager() {
  useCurrency();
  const { pushToast } = useStore();
  const [orders, setOrders] = useState<AdminOrder[]>(ADMIN_ORDERS);
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");
  const [channel, setChannel] = useState<"All" | OrderChannel>("All");
  const [paymentFilter, setPaymentFilter] = useState<"All" | AdminOrder["payment"]>("All");
  const [sort, setSort] = useState<"newest" | "oldest" | "total-desc" | "total-asc">("newest");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const overrides = loadOrderOverrides();
    if (Object.keys(overrides).length === 0) return;
    setOrders((current) =>
      current.map((order) => {
        const override = overrides[order.id];
        if (!override) return order;
        return { ...order, status: override.status, payment: override.payment ?? order.payment };
      }),
    );
  }, []);

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: orders.length };
    for (const order of orders) map[order.status] = (map[order.status] ?? 0) + 1;
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = orders.filter((order) => {
      if (tab !== "All" && order.status !== tab) return false;
      if (channel !== "All" && order.channel !== channel) return false;
      if (paymentFilter !== "All" && order.payment !== paymentFilter) return false;
      if (!q) return true;
      const items = order.items.map((item) => PRODUCT_MAP[item.productId]?.name ?? "").join(" ");
      return `${order.id} ${order.customer} ${order.email} ${order.city} ${items}`.toLowerCase().includes(q);
    });
    switch (sort) {
      case "oldest": return [...result].reverse();
      case "total-desc": return [...result].sort((a, b) => b.total - a.total);
      case "total-asc": return [...result].sort((a, b) => a.total - b.total);
      default: return result;
    }
  }, [orders, tab, channel, paymentFilter, sort, query]);

  const activeFilters = (channel !== "All" ? 1 : 0) + (paymentFilter !== "All" ? 1 : 0) + (sort !== "newest" ? 1 : 0) + (query.trim() ? 1 : 0);

  const selected = selectedId ? orders.find((order) => order.id === selectedId) ?? null : null;

  const updateStatus = (orderId: string, status: OrderStatus) => {
    const target = orders.find((order) => order.id === orderId);
    const nextPayment: AdminOrder["payment"] =
      status === "Refunded" ? "Refunded" : target?.payment === "Refunded" ? "Paid" : target?.payment ?? "Paid";
    setOrders((current) =>
      current.map((order) => (order.id === orderId ? { ...order, status, payment: nextPayment } : order)),
    );
    saveOrderOverride(orderId, { status, payment: nextPayment, updatedAt: "Just now" });
    if (target) {
      const templateByStatus: Record<OrderStatus, EmailTemplateId> = {
        Processing: "order_processing",
        Shipped: "order_shipped",
        Delivered: "order_delivered",
        Refunded: "order_refunded",
        Cancelled: "order_cancelled",
      };
      const origin = typeof window !== "undefined" ? window.location.origin : "https://yokamart.com";
      triggerEmail(templateByStatus[status], target.email, {
        toName: target.customer,
        storeId: "store_main",
        vars: buildOrderVars(target, origin),
        source: "orders-manager-status",
      });
    }
    pushToast("Order updated", `#${orderId} is now ${status.toLowerCase()} — customer tracking updated live.`, "success");
  };

  const sendLifecycleEmail = (templateId: EmailTemplateId, target: AdminOrder, extra: Record<string, unknown>, toast: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://yokamart.com";
    triggerEmail(templateId, target.email, {
      toName: target.customer,
      storeId: "store_main",
      vars: { ...buildOrderVars(target, origin), ...extra },
      source: "orders-manager-lifecycle",
    });
    pushToast("Email sent", toast, "success");
  };

  const exportCsv = () => {
    const headers = ["Order ID", "Customer", "Email", "Date", "Time", "Channel", "Shipping", "Payment", "Status", "Total (USD)"];
    const rows = filtered.map((order) => [
      order.id,
      order.customer,
      order.email,
      order.date,
      order.time,
      order.channel,
      order.shipping,
      order.payment,
      order.status,
      order.total.toFixed(2),
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "yokomart-orders.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    pushToast("Orders exported", `${filtered.length} orders saved to yokomart-orders.csv`, "success");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow-pill">Fulfilment</span>
          <h1 className="mt-2 text-[28px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">
            Orders
          </h1>
          <p className="mt-1.5 text-[13px] font-medium text-muted">
            Track, fulfil and update every order in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5 text-xs font-bold text-ink-soft shadow-sm transition hover:border-brand/30 hover:text-brand"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {SUMMARY.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex items-center gap-3.5 rounded-[24px] border border-white/90 bg-white p-4 shadow-[0_20px_46px_-38px_rgba(35,45,110,0.4)]"
            >
              <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl", item.tone)}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold text-muted">{item.label}</p>
                <p className="text-xl leading-tight font-extrabold tracking-[-0.03em] text-ink">{item.value}</p>
                <p className="truncate text-[10px] font-semibold text-muted/80">{item.note}</p>
              </div>
            </div>
          );
        })}
      </div>

      <AdminCard className="p-0 md:p-0">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-line p-4 md:p-5">
          <div className="flex shrink-0 gap-1.5">
            {TABS.map((item) => {
              const active = tab === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTab(item)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[11.5px] font-extrabold whitespace-nowrap transition-colors duration-200",
                    active
                      ? "gradient-brand text-white"
                      : "border border-line bg-white text-ink-soft hover:border-brand/30 hover:text-brand",
                  )}
                  aria-pressed={active}
                >
                  {item}
                  <span className={cn("rounded-full px-1.5 py-0.5 text-[10px]", active ? "bg-white/20 text-white" : "bg-mist text-muted")}>
                    {counts[item] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search order, customer, product…"
                aria-label="Search orders"
                className="field !w-[200px] !rounded-full !py-2 !pl-9 text-[11.5px]"
              />
            </div>
            <AdminSelect
              ariaLabel="Filter by channel"
              variant="pill"
              value={channel}
              onChange={(value) => setChannel(value as "All" | OrderChannel)}
              options={CHANNELS.map((option) => ({ value: option, label: option === "All" ? "All channels" : option }))}
            />
            <AdminSelect
              ariaLabel="Filter by payment"
              variant="pill"
              value={paymentFilter}
              onChange={(value) => setPaymentFilter(value as "All" | AdminOrder["payment"])}
              options={[
                { value: "All", label: "Any payment" },
                { value: "Paid", label: "Paid" },
                { value: "Pending", label: "Pending" },
                { value: "Refunded", label: "Refunded" },
              ]}
            />
            <AdminSelect
              ariaLabel="Sort orders"
              variant="pill"
              value={sort}
              onChange={(value) => setSort(value as "newest" | "oldest" | "total-desc" | "total-asc")}
              options={[
                { value: "newest", label: "Newest first" },
                { value: "oldest", label: "Oldest first" },
                { value: "total-desc", label: "Total: high to low" },
                { value: "total-asc", label: "Total: low to high" },
              ]}
            />
            {activeFilters > 0 ? (
              <button
                type="button"
                onClick={() => { setChannel("All"); setPaymentFilter("All"); setSort("newest"); setQuery(""); }}
                className="shrink-0 rounded-full bg-paper px-3 py-2 text-[10.5px] font-extrabold whitespace-nowrap text-brand-deep transition-colors hover:bg-lilac"
              >
                Clear {activeFilters}
              </button>
            ) : null}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-line bg-paper/70 text-[10px] font-extrabold tracking-[0.1em] text-muted uppercase">
                <th className="px-5 py-3.5 font-extrabold md:pl-6">Order</th>
                <th className="px-4 py-3.5 font-extrabold">Customer</th>
                <th className="px-4 py-3.5 font-extrabold">Date</th>
                <th className="px-4 py-3.5 font-extrabold">Items</th>
                <th className="px-4 py-3.5 font-extrabold">Channel</th>
                <th className="px-4 py-3.5 font-extrabold">Payment</th>
                <th className="px-4 py-3.5 font-extrabold">Total</th>
                <th className="px-4 py-3.5 font-extrabold">Status</th>
                <th className="px-5 py-3.5 md:pr-6" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-14 text-center">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lilac text-brand">
                      <Search className="h-6 w-6" />
                    </span>
                    <p className="mt-3 text-sm font-extrabold text-ink">No orders match these filters</p>
                    <p className="mt-1 text-xs text-muted">Try a different search, status or channel.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setTab("All");
                        setQuery("");
                        setChannel("All");
                      }}
                      className="mt-4 rounded-full bg-ink px-4 py-2 text-[11px] font-bold text-white transition hover:bg-brand"
                    >
                      Clear filters
                    </button>
                  </td>
                </tr>
              ) : (
                filtered.map((order) => {
                  const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);
                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedId(order.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") setSelectedId(order.id);
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`Open order ${order.id}`}
                      className={cn(
                        "group cursor-pointer outline-none transition hover:bg-paper/70 focus-visible:bg-lilac/40",
                        selectedId === order.id && "bg-lilac/30",
                      )}
                    >
                      <td className="px-5 py-4 md:pl-6">
                        <span className="block text-xs font-extrabold text-ink">#{order.id}</span>
                        <span className="mt-0.5 block text-[10.5px] font-semibold text-muted">
                          {order.shipping}
                        </span>
                      </td>
                      <td className="px-4 py-4">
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
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-ink">{order.customer}</p>
                            <p className="truncate text-[10px] font-medium text-muted">{order.city}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs font-medium text-muted">
                        <span className="block">{order.date.replace(", 2026", "")}</span>
                        <span className="mt-0.5 block text-[10.5px]">{order.time}</span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2">
                            {order.items.slice(0, 3).map((item) => {
                              const product = PRODUCT_MAP[item.productId];
                              if (!product) return null;
                              return (
                                <span
                                  key={item.productId}
                                  className="relative h-7 w-7 overflow-hidden rounded-lg border-2 border-white bg-mist"
                                >
                                  <Image src={product.image} alt="" fill sizes="28px" className="object-cover" />
                                </span>
                              );
                            })}
                          </div>
                          <span className="text-[11px] font-bold text-ink-soft">{itemCount}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-[11px] font-bold text-ink-soft">{order.channel}</span>
                      </td>
                      <td className="px-4 py-4">
                        <span className={cn("pill", PAYMENT_STYLES[order.payment])}>{order.payment}</span>
                      </td>
                      <td className="px-4 py-4 text-xs font-extrabold text-ink">{money(order.total)}</td>
                      <td className="px-4 py-4">
                        <span className={cn("pill", ORDER_STATUS_STYLES[order.status])}>{order.status}</span>
                      </td>
                      <td className="px-5 py-4 text-right md:pr-6">
                        <ChevronRight className="ml-auto h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3.5 text-[11px] font-semibold text-muted md:px-6">
          <span>
            Showing <span className="font-extrabold text-ink">{filtered.length}</span> of{" "}
            <span className="font-extrabold text-ink">{orders.length}</span> sample orders
          </span>
          <span>Click any row to open the order details</span>
        </div>
      </AdminCard>

      {/* Order detail drawer */}
      {selected ? (
        <div className="fixed inset-0 z-[160] flex justify-end" role="dialog" aria-modal="true" aria-label={`Order ${selected.id}`}>
          <button
            type="button"
            className="animate-fade-in absolute inset-0 cursor-default bg-ink/45 backdrop-blur-sm"
            onClick={() => setSelectedId(null)}
            aria-label="Close order details"
          />
          <aside data-lenis-prevent className="animate-slide-in-right relative flex h-full w-full max-w-[480px] flex-col overflow-y-auto bg-paper shadow-[-30px_0_80px_-30px_rgba(20,12,70,0.55)]">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white/92 px-5 py-4 backdrop-blur-xl">
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-brand uppercase">Order details</p>
                <h2 className="mt-0.5 text-lg font-extrabold tracking-[-0.02em] text-ink">#{selected.id}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-paper text-ink transition hover:bg-mist"
                aria-label="Close order details"
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-line bg-white p-4">
                <div>
                  <p className="text-[10.5px] font-bold text-muted">Order status</p>
                  <div className="mt-1.5">
                    <span className={cn("pill !px-3 !py-1.5 !text-[11px]", ORDER_STATUS_STYLES[selected.status])}>
                      {selected.status}
                    </span>
                  </div>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-[10px] font-bold text-green-700">
                  <span className="relative flex h-1.5 w-1.5"><span className="animate-soft-pulse absolute inline-flex h-full w-full rounded-full bg-green-400" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green-500" /></span>
                  Syncs live to customer tracking
                </p>
                <div className="text-[10.5px] font-bold text-muted">
                  Update status
                  <div className="mt-1.5 w-full min-w-[150px]">
                    <AdminSelect
                      ariaLabel="Update order status"
                      size="sm"
                      value={selected.status}
                      onChange={(value) => updateStatus(selected.id, value as OrderStatus)}
                      options={ORDER_STATUSES.map((status) => ({ value: status, label: status }))}
                    />
                  </div>
                </div>
              </div>

              <section className="rounded-[22px] border border-line bg-white p-4">
                <p className="text-[10.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Customer</p>
                <div className="mt-3 flex items-center gap-3">
                  {selected.avatar ? (
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full">
                      <Image src={selected.avatar} alt="" fill sizes="44px" className="object-cover" />
                    </span>
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky text-xs font-extrabold text-blue-700">
                      {selected.customer
                        .split(" ")
                        .map((part) => part[0])
                        .join("")}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-extrabold text-ink">{selected.customer}</p>
                    <p className="truncate text-[11px] font-medium text-muted">{selected.email}</p>
                  </div>
                  <a
                    href={`mailto:${selected.email}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-paper text-ink-soft transition hover:bg-lilac hover:text-brand"
                    aria-label={`Email ${selected.customer}`}
                  >
                    <Mail className="h-4 w-4" />
                  </a>
                </div>
                <div className="mt-3 rounded-xl bg-paper px-3.5 py-3 text-[11.5px] leading-relaxed font-medium text-ink-soft">
                  {selected.customer}
                  <br />
                  {selected.city}, {selected.country}
                </div>
              </section>

              <section className="rounded-[22px] border border-line bg-white p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[10.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Items</p>
                  <span className="text-[10.5px] font-bold text-muted">
                    {selected.items.reduce((sum, item) => sum + item.qty, 0)} units
                  </span>
                </div>
                <div className="mt-3 space-y-3">
                  {selected.items.map((item) => {
                    const product = PRODUCT_MAP[item.productId];
                    if (!product) return null;
                    return (
                      <div key={item.productId} className="flex items-center gap-3">
                        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-mist">
                          <Image src={product.image} alt="" fill sizes="48px" className="object-cover" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-extrabold text-ink">{product.name}</p>
                          <p className="mt-0.5 text-[10.5px] font-semibold text-muted">
                            {product.category} · Qty {item.qty}
                          </p>
                        </div>
                        <span className="text-xs font-extrabold text-ink">{money(product.price * item.qty)}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 space-y-2 border-t border-dashed border-line pt-3.5 text-xs">
                  <div className="flex justify-between text-ink-soft">
                    <span>Items subtotal</span>
                    <span className="font-bold text-ink">
                      {money(selected.items.reduce((sum, item) => sum + (PRODUCT_MAP[item.productId]?.price ?? 0) * item.qty, 0))}
                    </span>
                  </div>
                  <div className="flex justify-between text-ink-soft">
                    <span>{selected.shipping} shipping</span>
                    <span className="font-bold text-ink">
                      {money(Math.max(0, selected.total - selected.items.reduce((sum, item) => sum + (PRODUCT_MAP[item.productId]?.price ?? 0) * item.qty, 0)))}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-dashed border-line pt-2.5 text-sm font-extrabold text-ink">
                    <span>Total</span>
                    <span>{money(selected.total)}</span>
                  </div>
                </div>
              </section>

              <section className="rounded-[22px] border border-line bg-white p-4">
                <p className="text-[10.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Fulfilment</p>
                <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                  {[
                    { label: "Channel", value: selected.channel },
                    { label: "Shipping", value: selected.shipping },
                    { label: "Payment", value: `${selected.payment}` },
                    { label: "Placed", value: `${selected.date.replace(", 2026", "")}, ${selected.time}` },
                  ].map((row) => (
                    <div key={row.label} className="rounded-xl bg-paper px-3 py-2.5">
                      <p className="text-[10px] font-bold text-muted">{row.label}</p>
                      <p className="mt-0.5 font-extrabold text-ink">{row.value}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 space-y-0">
                  {timelineFor(selected).map((step, index, list) => (
                    <div key={step.label} className="flex gap-3">
                      <div className="relative flex flex-col items-center">
                        <span
                          className={cn(
                            "relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2",
                            step.done
                              ? "gradient-brand border-transparent text-white"
                              : "border-line bg-white text-transparent",
                          )}
                        >
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                        {index < list.length - 1 ? (
                          <span className={cn("w-[2px] flex-1", step.done ? "bg-brand/30" : "bg-line")} />
                        ) : null}
                      </div>
                      <div className="pb-4">
                        <p className={cn("text-xs font-extrabold", step.done ? "text-ink" : "text-muted")}>
                          {step.label}
                        </p>
                        <p className="mt-0.5 text-[10.5px] font-medium text-muted">{step.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-[22px] border border-line bg-white p-4">
                <p className="text-[10.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Delivery &amp; returns emails</p>
                <p className="mt-1 text-[10.5px] leading-relaxed font-medium text-muted">
                  Send the next step to {selected.customer} in one click. Status changes above email the customer automatically.
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => sendLifecycleEmail("order_out_for_delivery", selected, { courier: "Tunde from Yoka Express", deliveryWindow: "Today, 4:00 – 6:00 PM WAT" }, `Out-for-delivery notice sent to ${selected.email}.`)}
                    className="rounded-xl border border-line bg-paper/60 px-3 py-2.5 text-[10.5px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:bg-lilac/40 hover:text-brand-deep"
                  >
                    Out for delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => sendLifecycleEmail("return_approved", selected, { refundMethod: "Original payment method" }, `Return approval + prepaid label sent to ${selected.email}.`)}
                    className="rounded-xl border border-line bg-paper/60 px-3 py-2.5 text-[10.5px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:bg-lilac/40 hover:text-brand-deep"
                  >
                    Approve return
                  </button>
                  <button
                    type="button"
                    onClick={() => sendLifecycleEmail("return_received", selected, { refundMethod: "Original payment method", refundReference: `RF-${selected.id}` }, `Return-received notice sent to ${selected.email}.`)}
                    className="rounded-xl border border-line bg-paper/60 px-3 py-2.5 text-[10.5px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:bg-lilac/40 hover:text-brand-deep"
                  >
                    Mark return received
                  </button>
                  <button
                    type="button"
                    onClick={() => sendLifecycleEmail("return_declined", selected, { returnDeclineReason: "The item arrived outside the 30-day return window for this order. If you believe this is a mistake, reply to this email and we'll take another look." }, `Return update sent to ${selected.email}.`)}
                    className="rounded-xl border border-line bg-paper/60 px-3 py-2.5 text-[10.5px] font-extrabold text-ink-soft transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    Decline return
                  </button>
                </div>
              </section>

              <div className="grid grid-cols-2 gap-2.5 pb-2">
                <button
                  type="button"
                  onClick={() => pushToast("Packing slip ready", `Packing slip for #${selected.id} sent to the printer (demo).`, "success")}
                  className="rounded-2xl border border-line bg-white px-4 py-3 text-xs font-extrabold text-ink transition hover:border-brand/30 hover:text-brand"
                >
                  Print packing slip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const origin = typeof window !== "undefined" ? window.location.origin : "https://yokamart.com";
                    triggerEmail("support_reply", selected.email, {
                      toName: selected.customer,
                      storeId: "store_main",
                      vars: {
                        appUrl: origin,
                        firstName: selected.customer.split(/\s+/)[0],
                        customerName: selected.customer,
                        email: selected.email,
                        ticketId: `YM-HELP-${selected.id.replace(/[^0-9]/g, "").slice(-4) || "4820"}`,
                        ticketSubject: `Order ${selected.id}`,
                        ticketTopic: "Order help",
                        agentReply: `Here's a friendly update on order #${selected.id}: it is currently marked as ${selected.status.toLowerCase()}. We'll keep you posted at every step and you can track it any time from your orders page.`,
                        reference: `Order ${selected.id}`,
                        trackUrl: `${origin}/orders?tracking=${encodeURIComponent(selected.id)}`,
                      },
                      source: "orders-manager-email-customer",
                    });
                    pushToast("Email sent", `Support reply queued for ${selected.customer} · ${selected.email}.`, "success");
                  }}
                  className="btn-solid rounded-2xl px-4 py-3 text-xs font-extrabold text-white shadow-[0_14px_26px_-14px_rgba(70,60,230,0.9)] transition hover:brightness-105"
                >
                  Email customer
                </button>
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
