"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  Download,
  Heart,
  Mail,
  Search,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { ORDER_STATUS_STYLES } from "@/components/admin/AdminOverview";
import AdminSelect from "@/components/admin/AdminSelect";
import { AdminCard } from "@/components/admin/ui";
import { useStore } from "@/components/providers/StoreProvider";
import {
  ADMIN_CUSTOMERS,
  ADMIN_ORDERS,
  CUSTOMER_STATS,
  type CustomerSegment,
} from "@/lib/admin-data";
import { PRODUCT_MAP } from "@/lib/products";
import { cn, money, whole } from "@/lib/format";

import { useCurrency } from "@/lib/use-currency";
const SEGMENTS: ("All" | CustomerSegment)[] = ["All", "VIP", "Loyal", "New", "At risk"];

const SEGMENT_STYLES: Record<CustomerSegment, string> = {
  VIP: "bg-lilac text-brand-deep",
  Loyal: "bg-sky text-blue-700",
  New: "bg-mint text-emerald-700",
  "At risk": "bg-peach text-orange-700",
};

const STAT_META = [
  { icon: Users, tone: "bg-sky text-blue-700" },
  { icon: UserPlus, tone: "bg-mint text-emerald-700" },
  { icon: TrendingUp, tone: "bg-peach text-orange-600" },
  { icon: Heart, tone: "bg-lilac text-brand-deep" },
];

export default function CustomersManager() {
  useCurrency();
  const { pushToast } = useStore();
  const [segment, setSegment] = useState<"All" | CustomerSegment>("All");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sort, setSort] = useState<"top" | "orders" | "recent" | "name">("top");
  const [minSpend, setMinSpend] = useState<"all" | "500" | "1000" | "2000">("all");

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: ADMIN_CUSTOMERS.length };
    for (const customer of ADMIN_CUSTOMERS) map[customer.segment] = (map[customer.segment] ?? 0) + 1;
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = ADMIN_CUSTOMERS.filter((customer) => {
      if (segment !== "All" && customer.segment !== segment) return false;
      if (minSpend !== "all" && customer.spent < Number(minSpend)) return false;
      if (!q) return true;
      return `${customer.name} ${customer.email} ${customer.location}`.toLowerCase().includes(q);
    });
    switch (sort) {
      case "orders": return [...result].sort((a, b) => b.orders - a.orders);
      case "recent": return [...result].sort((a, b) => new Date(b.lastOrder).getTime() - new Date(a.lastOrder).getTime());
      case "name": return [...result].sort((a, b) => a.name.localeCompare(b.name));
      default: return [...result].sort((a, b) => b.spent - a.spent);
    }
  }, [segment, query, minSpend, sort]);

  const selected = selectedId ? ADMIN_CUSTOMERS.find((customer) => customer.id === selectedId) ?? null : null;
  const selectedOrders = selected
    ? ADMIN_ORDERS.filter((order) => order.customer === selected.name)
    : [];

  const exportCsv = () => {
    const headers = ["Name", "Email", "Location", "Orders", "Lifetime value (USD)", "Segment", "Last order", "Joined"];
    const rows = filtered.map((customer) => [
      customer.name,
      customer.email,
      customer.location,
      customer.orders,
      customer.spent.toFixed(2),
      customer.segment,
      customer.lastOrder,
      customer.joined,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "yokomart-customers.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    pushToast("Customers exported", `${filtered.length} customers saved to yokomart-customers.csv`, "success");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow-pill">Audience</span>
          <h1 className="mt-2 text-[28px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">
            Customers
          </h1>
          <p className="mt-1.5 text-[13px] font-medium text-muted">
            Understand who shops with you — and turn first-time buyers into regulars.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5 text-xs font-bold text-ink-soft shadow-sm transition hover:border-brand/30 hover:text-brand"
        >
          <Download className="h-4 w-4" />
          Export customers
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {CUSTOMER_STATS.map((stat, index) => {
          const meta = STAT_META[index];
          const Icon = meta.icon;
          const tones: Record<string, string> = {
            sky: "from-[#f1f7ff] to-[#dcebff] border-[#d4e6ff]",
            mint: "from-[#f0fbf5] to-[#ddf5e8] border-[#cdeedc]",
            peach: "from-[#fff6ef] to-[#ffe7d8] border-[#ffe2cf]",
            lilac: "from-[#f6f2ff] to-[#eae3ff] border-[#e0d8ff]",
          };
          return (
            <div
              key={stat.label}
              className={cn("rounded-[24px] border bg-gradient-to-br p-5", tones[stat.tone])}
            >
              <div className="flex items-start justify-between">
                <span className={cn("flex h-10 w-10 items-center justify-center rounded-2xl", meta.tone)}>
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2.5 py-1 text-[10.5px] font-extrabold text-emerald-700">
                  <TrendingUp className="h-3 w-3" />
                  {stat.delta}
                </span>
              </div>
              <p className="mt-4 text-[11.5px] font-bold text-ink-soft/70">{stat.label}</p>
              <p className="mt-0.5 text-[28px] leading-tight font-extrabold tracking-[-0.035em] text-ink">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      <AdminCard className="p-0 md:p-0">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-line p-4 md:p-5">
          <div className="flex shrink-0 gap-1.5">
            {SEGMENTS.map((item) => {
              const active = segment === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setSegment(item)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[11.5px] font-extrabold whitespace-nowrap transition-colors duration-200",
                    active
                      ? "gradient-brand text-white"
                      : "border border-line bg-white text-ink-soft hover:border-brand/30 hover:text-brand",
                  )}
                  aria-pressed={active}
                >
                  {item}
                  <span className={cn("rounded-full px-1.5 py-0.5 text-[10px]", active ? "bg-white/20 text-white" : "bg-mist text-muted")}>{counts[item] ?? 0}</span>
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
                placeholder="Search name, email or city…"
                aria-label="Search customers"
                className="field !w-[200px] !rounded-full !py-2 !pl-9 text-[11.5px]"
              />
            </div>
            <AdminSelect
              ariaLabel="Minimum lifetime spend"
              variant="pill"
              value={minSpend}
              onChange={(value) => setMinSpend(value as "all" | "500" | "1000" | "2000")}
              options={[
                { value: "all", label: "Any spend" },
                { value: "500", label: `${whole(500)}+ lifetime` },
                { value: "1000", label: `${whole(1000)}+ lifetime` },
                { value: "2000", label: `${whole(2000)}+ lifetime` },
              ]}
            />
            <AdminSelect
              ariaLabel="Sort customers"
              variant="pill"
              value={sort}
              onChange={(value) => setSort(value as "top" | "orders" | "recent" | "name")}
              options={[
                { value: "top", label: "Top spenders" },
                { value: "orders", label: "Most orders" },
                { value: "recent", label: "Most recent" },
                { value: "name", label: "Name: A to Z" },
              ]}
            />
            {query.trim() || minSpend !== "all" || sort !== "top" ? (
              <button type="button" onClick={() => { setQuery(""); setMinSpend("all"); setSort("top"); }} className="shrink-0 rounded-full bg-paper px-3 py-2 text-[10.5px] font-extrabold whitespace-nowrap text-brand-deep transition-colors hover:bg-lilac">Clear</button>
            ) : null}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-line bg-paper/70 text-[10px] font-extrabold tracking-[0.1em] text-muted uppercase">
                <th className="px-5 py-3.5 font-extrabold md:pl-6">Customer</th>
                <th className="px-4 py-3.5 font-extrabold">Location</th>
                <th className="px-4 py-3.5 font-extrabold">Orders</th>
                <th className="px-4 py-3.5 font-extrabold">Lifetime value</th>
                <th className="px-4 py-3.5 font-extrabold">Segment</th>
                <th className="px-4 py-3.5 font-extrabold">Last order</th>
                <th className="px-5 py-3.5 md:pr-6" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lilac text-brand">
                      <Search className="h-6 w-6" />
                    </span>
                    <p className="mt-3 text-sm font-extrabold text-ink">No customers found</p>
                    <p className="mt-1 text-xs text-muted">Try another name, email or segment.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((customer) => (
                  <tr
                    key={customer.id}
                    onClick={() => setSelectedId(customer.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") setSelectedId(customer.id);
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`Open profile for ${customer.name}`}
                    className="group cursor-pointer outline-none transition hover:bg-paper/70 focus-visible:bg-lilac/40"
                  >
                    <td className="px-5 py-4 md:pl-6">
                      <div className="flex items-center gap-3">
                        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-white">
                          <Image src={customer.avatar} alt="" fill sizes="40px" className="object-cover" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-ink">{customer.name}</p>
                          <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">{customer.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs font-semibold text-ink-soft">{customer.location}</td>
                    <td className="px-4 py-4 text-xs font-extrabold text-ink">{customer.orders}</td>
                    <td className="px-4 py-4 text-xs font-extrabold text-ink">{money(customer.spent)}</td>
                    <td className="px-4 py-4">
                      <span className={cn("pill", SEGMENT_STYLES[customer.segment])}>{customer.segment}</span>
                    </td>
                    <td className="px-4 py-4 text-xs font-medium text-muted">
                      {customer.lastOrder.replace(", 2026", "")}
                    </td>
                    <td className="px-5 py-4 text-right md:pr-6">
                      <ChevronRight className="ml-auto h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3.5 text-[11px] font-semibold text-muted md:px-6">
          <span>
            Showing <span className="font-extrabold text-ink">{filtered.length}</span> of{" "}
            <span className="font-extrabold text-ink">{ADMIN_CUSTOMERS.length}</span> sampled customers
          </span>
          <span>Click any customer to open their profile</span>
        </div>
      </AdminCard>

      <p className="pb-2 text-center text-[10.5px] font-medium text-muted">
        Demo workspace · Customer profiles and order history are sample data until the store API is connected.
      </p>

      {/* Customer drawer */}
      {selected ? (
        <div className="fixed inset-0 z-[160] flex justify-end" role="dialog" aria-modal="true" aria-label={`Customer ${selected.name}`}>
          <button
            type="button"
            className="animate-fade-in absolute inset-0 cursor-default bg-ink/45 backdrop-blur-sm"
            onClick={() => setSelectedId(null)}
            aria-label="Close customer profile"
          />
          <aside data-lenis-prevent className="animate-slide-in-right relative flex h-full w-full max-w-[440px] flex-col overflow-y-auto bg-paper shadow-[-30px_0_80px_-30px_rgba(20,12,70,0.55)]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white/92 px-5 py-4 backdrop-blur-xl">
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-brand uppercase">Customer profile</p>
                <h2 className="mt-0.5 text-lg font-extrabold tracking-[-0.02em] text-ink">{selected.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-paper text-ink transition hover:bg-mist"
                aria-label="Close customer profile"
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="rounded-[24px] border border-line bg-white p-5 text-center">
                <span className="relative mx-auto block h-20 w-20 overflow-hidden rounded-[26px] ring-4 ring-lilac">
                  <Image src={selected.avatar} alt="" fill sizes="80px" className="object-cover" />
                </span>
                <h3 className="mt-3.5 text-lg font-extrabold tracking-[-0.02em] text-ink">{selected.name}</h3>
                <p className="mt-0.5 text-xs font-medium text-muted">{selected.email}</p>
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                  <span className={cn("pill", SEGMENT_STYLES[selected.segment])}>{selected.segment}</span>
                  <span className="pill bg-paper text-ink-soft">{selected.location}</span>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-2">
                  {[
                    { label: "Orders", value: String(selected.orders) },
                    { label: "Lifetime", value: money(selected.spent) },
                    { label: "Avg. order", value: money(selected.spent / Math.max(1, selected.orders)) },
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl bg-paper px-2 py-3">
                      <p className="text-[13px] font-extrabold text-ink">{item.value}</p>
                      <p className="mt-0.5 text-[9.5px] font-bold text-muted">{item.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[24px] border border-line bg-white p-4">
                <p className="text-[10.5px] font-extrabold tracking-[0.12em] text-muted uppercase">
                  Recent orders from this customer
                </p>
                {selectedOrders.length > 0 ? (
                  <div className="mt-3 space-y-2.5">
                    {selectedOrders.map((order) => (
                      <div key={order.id} className="flex items-center gap-3 rounded-2xl bg-paper p-3">
                        <div className="flex -space-x-2">
                          {order.items.slice(0, 2).map((item) => {
                            const product = PRODUCT_MAP[item.productId];
                            if (!product) return null;
                            return (
                              <span
                                key={item.productId}
                                className="relative h-9 w-9 overflow-hidden rounded-xl border-2 border-white bg-mist"
                              >
                                <Image src={product.image} alt="" fill sizes="36px" className="object-cover" />
                              </span>
                            );
                          })}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-extrabold text-ink">#{order.id}</p>
                          <p className="mt-0.5 text-[10.5px] font-medium text-muted">
                            {order.date.replace(", 2026", "")} · {order.items.reduce((sum, item) => sum + item.qty, 0)} items
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-extrabold text-ink">{money(order.total)}</p>
                          <span className={cn("pill mt-1 !px-2 !py-0.5 !text-[9.5px]", ORDER_STATUS_STYLES[order.status])}>
                            {order.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2.5 rounded-2xl bg-paper px-4 py-5 text-center text-xs font-semibold text-muted">
                    No recent orders in the sample window.
                  </p>
                )}
              </div>

              <div className="rounded-[24px] border border-line bg-white p-4">
                <p className="text-[10.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Details</p>
                <dl className="mt-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-medium text-muted">Customer since</dt>
                    <dd className="font-extrabold text-ink">{selected.joined}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-medium text-muted">Last order</dt>
                    <dd className="font-extrabold text-ink">{selected.lastOrder}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-medium text-muted">Marketing opt-in</dt>
                    <dd className="font-extrabold text-emerald-700">Email · Yes</dd>
                  </div>
                </dl>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pb-2">
                <a
                  href={`mailto:${selected.email}`}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-xs font-extrabold text-ink transition hover:border-brand/30 hover:text-brand"
                >
                  <Mail className="h-4 w-4" />
                  Email
                </a>
                <button
                  type="button"
                  onClick={() =>
                    pushToast("Promo code drafted", `A personal 10% code is ready for ${selected.name}.`, "success")
                  }
                  className="btn-solid inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-extrabold text-white shadow-[0_14px_26px_-14px_rgba(70,60,230,0.9)] transition hover:brightness-105"
                >
                  <ArrowUpRight className="h-4 w-4" />
                  Send a perk
                </button>
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
