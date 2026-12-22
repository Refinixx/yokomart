"use client";

/* eslint-disable react-hooks/set-state-in-effect -- saved settings are hydrated after mount to avoid SSR mismatches */

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Banknote,
  Bell,
  Check,
  CreditCard,
  ExternalLink,
  Globe,
  LayoutGrid,
  Lock,
  Megaphone,
  Plug,
  RefreshCw,
  Save,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Truck,
  Wallet,
  Plus,
} from "lucide-react";
import {
  DEFAULT_DELIVERY,
  DELIVERY_STORAGE_KEY,
  loadDelivery,
  saveDelivery,
  type DeliverySettings,
} from "@/lib/delivery";
import { ACCENT_IDS, ACCENT_THEMES, DEFAULT_ACCENT_ID, SETTINGS_SAVED_EVENT } from "@/lib/theme";
import { REFERENCE_CURRENCY } from "@/lib/currency";
import {
  DEFAULT_MARQUEE,
  DEFAULT_SETTINGS as DEFAULTS,
  SETTINGS_STORAGE_KEY as STORAGE_KEY,
  loadSettings,
  type SettingsState,
  type MarqueeItem,
  type MarqueeSettings,
} from "@/lib/settings";
import AdminSelect from "@/components/admin/AdminSelect";
import MarqueeIcon, { MARQUEE_ICON_OPTIONS, MARQUEE_SEPARATOR_OPTIONS } from "@/components/store/MarqueeIcon";
import { Toggle } from "@/components/admin/ui";
import { useStore } from "@/components/providers/StoreProvider";
import { currentTimeLabel, triggerEmail } from "@/lib/email-trigger";
import { getActiveStoreAccount } from "@/lib/stores";
import { cn, money } from "@/lib/format";

import { useCurrency } from "@/lib/use-currency";
/* ------------------------------ types + defaults ------------------------------ */

type TabId = "general" | "appearance" | "marquee" | "currencies" | "delivery" | "pos" | "astra" | "payments" | "notifications";

interface CurrencyRow {
  code: string;
  symbol: string;
  name: string;
  rate: string;
  enabled: boolean;
}

const TABS: { id: TabId; label: string; hint: string; icon: typeof Store }[] = [
  { id: "general", label: "General", hint: "Store profile & tax basics", icon: Store },
  { id: "appearance", label: "Appearance", hint: "UI settings & branding", icon: Sparkles },
  { id: "marquee", label: "Home marquee", hint: "Ticker text, icons & speed", icon: Megaphone },
  { id: "currencies", label: "Currencies", hint: "Base, rates & rounding", icon: Globe },
  { id: "delivery", label: "Delivery & zones", hint: "Rates, zones & pickup", icon: Truck },
  { id: "pos", label: "Point of Sale", hint: "Outlet, receipts & hardware", icon: ShoppingBag },
  { id: "astra", label: "Astra Theme", hint: "Storefront theme controls", icon: LayoutGrid },
  { id: "payments", label: "Payments", hint: "Methods, capture & payouts", icon: CreditCard },
  { id: "notifications", label: "Notifications", hint: "Email alerts & digests", icon: Bell },
];

const ACCENTS = ACCENT_IDS.map((id) => {
  const theme = ACCENT_THEMES[id];
  return { id, label: theme.label, brand: theme.brand, deep: theme.deep, soft: theme.soft, chip: theme.brand };
});

/* ------------------------------ small form atoms ------------------------------ */

function Field({ label, value, onChange, error, hint, placeholder, span, disabled }: { label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string; placeholder?: string; span?: boolean; disabled?: boolean }) {
  return (
    <label className={cn(span && "sm:col-span-2")}>
      <span className="field-label">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} className={cn("field !rounded-xl !py-2.5 text-[12.5px]", error && "!border-rose-300 !bg-rose-50/40", disabled && "!bg-paper !text-muted")} />
      {error ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{error}</span> : hint ? <span className="mt-1 block text-[10.5px] font-medium text-muted">{hint}</span> : null}
    </label>
  );
}

function SelectField({ label, value, onChange, options, hint, span }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; hint?: string; span?: boolean }) {
  return (
    <div className={cn(span && "sm:col-span-2")}>
      <span className="field-label">{label}</span>
      <AdminSelect ariaLabel={label} size="sm" value={value} onChange={onChange} options={options} />
      {hint ? <span className="mt-1 block text-[10.5px] font-medium text-muted">{hint}</span> : null}
    </div>
  );
}

function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-paper p-1">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} aria-pressed={value === o.value} className={cn("rounded-xl px-3.5 py-2 text-[11.5px] font-extrabold transition-colors duration-200", value === o.value ? "bg-white text-ink" : "text-muted hover:bg-white/60 hover:text-ink")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function ToggleRow({ title, copy, checked, onChange, locked }: { title: string; copy: string; checked: boolean; onChange: (v: boolean) => void; locked?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-[12.5px] font-extrabold text-ink">{title}{locked ? <Lock className="h-3 w-3 text-muted" /> : null}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed font-medium text-muted">{copy}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} disabled={locked} />
    </div>
  );
}

function Panel({ title, subtitle, icon: Icon, children, right }: { title: string; subtitle: string; icon: typeof Store; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="rounded-[26px] border border-[#efede6] bg-white p-5 shadow-[0_26px_55px_-42px_rgba(40,34,24,0.45)] md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-lilac text-brand-deep"><Icon className="h-[18px] w-[18px]" /></span>
          <div>
            <h2 className="text-[15px] font-extrabold tracking-[-0.01em] text-ink">{title}</h2>
            <p className="mt-0.5 text-[11px] font-medium text-muted">{subtitle}</p>
          </div>
        </div>
        {right}
      </div>
      <div className="pt-5">{children}</div>
    </section>
  );
}

/* ---------------------------------- component ---------------------------------- */

export default function SettingsForm() {
  useCurrency();
  const { pushToast } = useStore();
  const [tab, setTab] = useState<TabId>("general");
  const [s, setS] = useState<SettingsState>(DEFAULTS);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [delivery, setDelivery] = useState<DeliverySettings>(DEFAULT_DELIVERY);

  useEffect(() => {
    setS(loadSettings());
    setDelivery(loadDelivery());
    try {
      const requested = new URLSearchParams(window.location.search).get("tab");
      if (requested && TABS.some((item) => item.id === requested)) setTab(requested as TabId);
    } catch {
      // ignore malformed URLs
    }
    setHydrated(true);
  }, []);

  const touch = () => setDirty(true);
  const patch = <K extends keyof SettingsState>(section: K, value: Partial<SettingsState[K]>) => {
    setS((cur) => ({ ...cur, [section]: { ...cur[section], ...value } }));
    touch();
  };

  const save = () => {
    const next: Record<string, string> = {};
    if (!s.store.name.trim()) next.name = "Store name is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.store.email.trim())) next.email = "Enter a valid support email.";
    if (!s.store.address.trim()) next.address = "Add a business address for receipts and payouts.";
    if (s.payments.statementDescriptor.trim().length < 3) next.descriptor = "Use at least 3 characters.";
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setTab("general");
      pushToast("Check the highlighted fields", "A couple of details still need your attention.", "error");
      return;
    }
    const cleanItems = s.marquee.items
      .map((item) => ({ ...item, text: item.text.trim() }))
      .filter((item) => item.text.length > 0);
    const payload: SettingsState = {
      ...s,
      marquee: { ...s.marquee, items: cleanItems.length > 0 ? cleanItems : DEFAULT_MARQUEE.items },
    };
    setS(payload);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      saveDelivery(delivery);
    } catch {
      // storage unavailable; in-memory only
    }
    window.dispatchEvent(new CustomEvent(SETTINGS_SAVED_EVENT));
    setDirty(false);
    pushToast("Settings saved", "Your UI, currencies, delivery and storefront settings now apply across the entire site.", "success");
  };

  const resetDemo = () => {
    try {
      ["yokomart.cart.v1", "yokomart.favorites.v1", "yokomart.promo.v1", "yokomart.integrations.v1", "yokomart.settings.v1", "yokomart.storefront.v1", "yokomart.vendor-store.v1", "yokomart.store-draft.v1", "yokomart.store-accounts.v1", "yokomart.active-store.v1", STORAGE_KEY, DELIVERY_STORAGE_KEY].forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // ignore
    }
    setS(DEFAULTS);
    setDelivery(DEFAULT_DELIVERY);
    setDirty(false);
    setErrors({});
    window.dispatchEvent(new CustomEvent(SETTINGS_SAVED_EVENT));
    pushToast("Demo data reset", "Cart, favourites, channels and settings are back to defaults.", "info");
  };

  const sendPayoutConfirmation = () => {
    const account = getActiveStoreAccount();
    const ownerName = account?.owner.fullName?.trim() || "Store owner";
    const email = account?.owner.email?.trim() || s.notifications.replyTo || s.store.email;
    if (!email) {
      pushToast("Add a store email first", "Set a support email before sending payout confirmations.", "error");
      return;
    }
    const origin = typeof window !== "undefined" ? window.location.origin : "https://yokamart.com";
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    const fmt = (date: Date) => date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    triggerEmail("payout_sent", email, {
      toName: ownerName,
      storeId: account?.id || "store_main",
      vars: {
        appUrl: origin,
        firstName: ownerName.split(/\s+/)[0] || "there",
        customerName: ownerName,
        ownerName,
        email,
        storeName: account?.store.name || s.store.name,
        payoutAmount: 8420,
        payoutReference: `PO-YM-${Math.floor(10000 + Math.random() * 89999)}`,
        payoutPeriod: `${fmt(weekAgo)} – ${fmt(now)}`,
        payoutBank: "Bank account ending 4821",
        payoutArrival: "1–2 business days",
        time: currentTimeLabel(),
      },
      source: "settings-payout-confirmation",
    });
    pushToast("Payout confirmation sent", `${money(8420)} payout receipt emailed to ${email}.`, "success");
  };

  const accent = ACCENTS.find((a) => a.id === s.ui.accent) ?? ACCENTS[0];
  const radiusClass = s.ui.radius === "rounded" ? "rounded-2xl" : s.ui.radius === "soft" ? "rounded-xl" : "rounded-md";
  const pad = s.ui.density === "compact" ? "p-3" : "p-4";

  const patchDelivery = (patch: Partial<DeliverySettings>) => {
    setDelivery((cur) => ({ ...cur, ...patch }));
    touch();
  };
  const updateRate = (zoneId: string, rateId: string, patch: Partial<DeliverySettings["zones"][number]["rates"][number]>) => {
    setDelivery((cur) => ({
      ...cur,
      zones: cur.zones.map((z) => (z.id === zoneId ? { ...z, rates: z.rates.map((r) => (r.id === rateId ? { ...r, ...patch } : r)) } : z)),
    }));
    touch();
  };
  const patchMarquee = (patch: Partial<MarqueeSettings>) => {
    setS((cur) => ({ ...cur, marquee: { ...cur.marquee, ...patch } }));
    touch();
  };
  const updateMarqueeItem = (id: string, patch: Partial<MarqueeItem>) => {
    setS((cur) => ({
      ...cur,
      marquee: { ...cur.marquee, items: cur.marquee.items.map((item) => (item.id === id ? { ...item, ...patch } : item)) },
    }));
    touch();
  };
  const addMarqueeItem = () => {
    const item: MarqueeItem = { id: `marquee-${Date.now()}`, text: "New announcement", style: "default", icon: "Sparkles" };
    setS((cur) => ({ ...cur, marquee: { ...cur.marquee, items: [...cur.marquee.items, item] } }));
    touch();
  };
  const removeMarqueeItem = (id: string) => {
    setS((cur) => ({
      ...cur,
      marquee: {
        ...cur.marquee,
        items: cur.marquee.items.length > 1 ? cur.marquee.items.filter((item) => item.id !== id) : cur.marquee.items,
      },
    }));
    touch();
  };
  const moveMarqueeItem = (id: string, direction: -1 | 1) => {
    setS((cur) => {
      const index = cur.marquee.items.findIndex((item) => item.id === id);
      const target = index + direction;
      if (index === -1 || target < 0 || target >= cur.marquee.items.length) return cur;
      const items = [...cur.marquee.items];
      const [moved] = items.splice(index, 1);
      items.splice(target, 0, moved);
      return { ...cur, marquee: { ...cur.marquee, items } };
    });
    touch();
  };

  const currencyRow = (row: CurrencyRow) => {
    const isReference = row.code === REFERENCE_CURRENCY;
    return (
      <div key={row.code} className="flex flex-wrap items-center gap-3 rounded-2xl bg-paper px-3.5 py-3">
        <span className="flex h-9 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[12px] font-extrabold text-ink">{row.symbol}</span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold text-ink">{row.code} <span className="ml-1 font-semibold text-muted">· {row.name}</span></p>
          <p className="mt-0.5 text-[10px] font-semibold text-muted">{isReference ? "Reference currency · rate fixed at 1.00" : `1 USD = ${row.rate} ${row.code}`}</p>
        </div>
        {isReference ? (
          <span className="rounded-full bg-lilac px-2.5 py-1 text-[9.5px] font-extrabold text-brand-deep uppercase">Reference</span>
        ) : (
          <label className="flex items-center gap-1.5 text-[10.5px] font-bold text-muted">
            Rate
            <input value={row.rate} onChange={(e) => patch("currencies", { rows: s.currencies.rows.map((r) => (r.code === row.code ? { ...r, rate: e.target.value } : r)) })} disabled={!row.enabled} className="w-[72px] rounded-lg border border-line bg-white px-2.5 py-1.5 text-right text-[11.5px] font-extrabold text-ink focus:border-brand/40 focus:outline-none disabled:opacity-45" />
          </label>
        )}
        <Toggle checked={isReference || row.enabled} onChange={(v) => { if (!isReference) patch("currencies", { rows: s.currencies.rows.map((r) => (r.code === row.code ? { ...r, enabled: v } : r)) }); }} label={`${row.code} enabled`} disabled={isReference} />
      </div>
    );
  };

  const activeCurrencyRow = s.currencies.rows.find((r) => r.code === s.store.currency) ?? s.currencies.rows[0];
  const activeCurrencyRate = Number(activeCurrencyRow?.rate) || 1;
  let previewAmount = 100 * activeCurrencyRate;
  if (s.currencies.rounding === "nearest") previewAmount = Math.round(previewAmount);
  else if (s.currencies.rounding === "ninetyNine") previewAmount = Math.floor(previewAmount) + 0.99;
  const previewDigits = s.currencies.decimals === "0" ? 0 : 2;
  const previewNumber = previewAmount.toLocaleString("en-US", { minimumFractionDigits: previewDigits, maximumFractionDigits: previewDigits });
  const currencyPreview = s.currencies.position === "before" ? `${activeCurrencyRow?.symbol ?? "$"}${previewNumber}` : `${previewNumber} ${activeCurrencyRow?.symbol ?? "$"}`;
  const currencyOptions = s.currencies.rows.map((r) => ({ value: r.code, label: `${r.code} — ${r.name} (${r.symbol})` }));
  const astraCols = Number(s.astra.columns);
  const btnRadius = s.astra.buttonShape === "pill" ? "rounded-full" : s.astra.buttonShape === "square" ? "rounded-md" : "rounded-xl";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow-pill">Workspace</span>
          <h1 className="mt-2 text-[28px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">Settings</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] font-medium text-muted">Store profile, UI preferences, currencies, delivery zones, point of sale, Astra storefront theme, payments and notifications — all in one place.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {dirty ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-butter/60 px-3 py-1.5 text-[10.5px] font-extrabold text-ink"><span className="h-1.5 w-1.5 rounded-full bg-orange-500" />Unsaved changes</span>
          ) : hydrated ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1.5 text-[10.5px] font-extrabold text-emerald-700"><Check className="h-3 w-3" strokeWidth={3} />All changes saved</span>
          ) : null}
          <button type="button" onClick={save} className="btn-solid inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-extrabold text-white transition hover:brightness-105"><Save className="h-4 w-4" />Save changes</button>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[264px_minmax(0,1fr)] lg:items-start">
        {/* Tabs */}
        <aside className="min-w-0 rounded-[26px] border border-[#efede6] bg-white p-3 shadow-[0_26px_55px_-42px_rgba(40,34,24,0.45)] lg:sticky lg:top-[94px]">
          <div className="no-scrollbar flex w-full min-w-0 gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible">
            {TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button key={item.id} type="button" onClick={() => setTab(item.id)} aria-pressed={active} className={cn("flex shrink-0 items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors duration-200 lg:w-full", active ? "gradient-brand text-white hover:brightness-110" : "text-ink-soft hover:bg-paper/70 hover:text-ink")}>
                  <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition", active ? "bg-white/15 text-white" : "bg-paper text-brand-deep")}><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-extrabold whitespace-nowrap">{item.label}</span>
                    <span className={cn("mt-0.5 hidden text-[10px] font-medium lg:block", active ? "text-white/65" : "text-muted")}>{item.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 hidden rounded-2xl bg-paper p-3.5 lg:block">
            <p className="text-[11px] leading-relaxed font-semibold text-ink-soft">Settings save to this browser. Real payment keys, POS hardware and channel APIs plug in with the backend.</p>
            <button type="button" onClick={save} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-3.5 py-2.5 text-[11px] font-extrabold text-white transition-colors duration-200 hover:bg-ink-soft"><Save className="h-3.5 w-3.5" />Save changes</button>
          </div>
        </aside>

        {/* Active tab panel */}
        <div key={tab} className="min-w-0 space-y-5">
          {tab === "delivery" ? (
            <>
              <Panel title="Delivery controls" subtitle="Pickup, handling and fulfilment details shown at checkout." icon={Truck} right={<span className="pill bg-mint text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Live at checkout</span>}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField label="Handling time" value={delivery.handlingTime} onChange={(v) => patchDelivery({ handlingTime: v })} options={["Same day — order before 2pm WAT", "Next business day", "1–2 business days"].map((v) => ({ value: v, label: v }))} span />
                  <Field label="Pickup ready time" value={delivery.pickupReady} onChange={(v) => patchDelivery({ pickupReady: v })} hint="Shown beside the pickup option at checkout." />
                  <Field label="Pickup address" value={delivery.pickupAddress} onChange={(v) => patchDelivery({ pickupAddress: v })} hint="Shown on the pickup option and confirmation." />
                </div>
                <div className="mt-4 divide-y divide-line border-t border-line pt-2">
                  <ToggleRow title="Pickup point" copy="Let shoppers collect free from your pickup hub at checkout." checked={delivery.pickupEnabled} onChange={(v) => patchDelivery({ pickupEnabled: v })} />
                  <ToggleRow title="Shipping confirmation emails" copy="Send tracking details as soon as a parcel leaves the studio." checked={delivery.trackingEmails} onChange={(v) => patchDelivery({ trackingEmails: v })} />
                </div>
              </Panel>
              <Panel title="Delivery prices by zone" subtitle="Set the standard and express delivery fee for every Nigeria INEC zone. These prices are used live in the bag, drawer and checkout." icon={Globe} right={<span className="rounded-full bg-paper px-3 py-1.5 text-[10.5px] font-extrabold text-muted">Base currency · USD</span>}>
                <div className="space-y-3">
                  {delivery.zones.map((zone) => {
                    const flatRate = zone.rates.find((rate) => rate.type === "flat");
                    const expressRate = zone.rates.find((rate) => rate.type === "express");
                    const standardFee = flatRate?.price ?? 0;
                    const expressFee = expressRate?.price ?? 0;
                    return (
                      <div key={zone.id} className="rounded-[22px] border border-line bg-paper/45 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-extrabold text-ink">{zone.name}</p>
                            <p className="mt-0.5 line-clamp-1 text-[10px] font-medium text-muted">{zone.regions}</p>
                          </div>
                          <span className="rounded-full bg-white px-2.5 py-1 text-[9.5px] font-extrabold tracking-[0.08em] text-muted uppercase">{zone.id.replace("zone-", "")} zone</span>
                        </div>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                          <label className="block">
                            <span className="field-label">Standard fee</span>
                            <span className="flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3 focus-within:border-brand/40">
                              <span className="text-[11px] font-extrabold text-muted">$</span>
                              <input type="number" min="0" step="0.5" value={standardFee} disabled={!flatRate} onChange={(event) => { if (flatRate) updateRate(zone.id, flatRate.id, { price: Math.max(0, Number(event.target.value) || 0) }); }} aria-label={`Standard delivery fee for ${zone.name}`} className="h-full w-full min-w-0 bg-transparent text-[12.5px] font-extrabold text-ink outline-none disabled:opacity-40" />
                            </span>
                          </label>
                          <label className="block">
                            <span className="field-label">Express fee</span>
                            <span className="flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3 focus-within:border-brand/40">
                              <span className="text-[11px] font-extrabold text-muted">$</span>
                              <input type="number" min="0" step="0.5" value={expressFee} disabled={!expressRate} onChange={(event) => { if (expressRate) updateRate(zone.id, expressRate.id, { price: Math.max(0, Number(event.target.value) || 0) }); }} aria-label={`Express delivery fee for ${zone.name}`} className="h-full w-full min-w-0 bg-transparent text-[12.5px] font-extrabold text-ink outline-none disabled:opacity-40" />
                            </span>
                          </label>
                          <label className="block">
                            <span className="field-label">Standard ETA</span>
                            <input value={flatRate?.eta ?? ""} disabled={!flatRate} onChange={(event) => { if (flatRate) updateRate(zone.id, flatRate.id, { eta: event.target.value }); }} aria-label={`Standard delivery estimate for ${zone.name}`} className="field !h-10 !rounded-xl !py-2 text-[11.5px] disabled:opacity-40" />
                          </label>
                          <label className="block">
                            <span className="field-label">Express ETA</span>
                            <input value={expressRate?.eta ?? ""} disabled={!expressRate} onChange={(event) => { if (expressRate) updateRate(zone.id, expressRate.id, { eta: event.target.value }); }} aria-label={`Express delivery estimate for ${zone.name}`} className="field !h-10 !rounded-xl !py-2 text-[11.5px] disabled:opacity-40" />
                          </label>
                        </div>
                        <p className="mt-2.5 text-[10px] font-semibold text-muted">Storefront: <span className="text-ink">{money(standardFee)}</span> standard · <span className="text-ink">{money(expressFee)}</span> express</p>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-4 rounded-2xl bg-paper px-4 py-3 text-[10.5px] leading-relaxed font-medium text-muted">Prices are saved in USD and automatically converted into the storefront&apos;s active currency. Changes apply everywhere delivery is shown as soon as you save.</p>
              </Panel>
            </>
          ) : null}

          {tab === "general" ? (
            <>
              <Panel title="Store profile" subtitle="How YokaMart appears to customers and on receipts." icon={Store}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Store name" value={s.store.name} onChange={(v) => { patch("store", { name: v }); setErrors((e) => ({ ...e, name: "" })); }} error={errors.name} />
                  <Field label="Support email" value={s.store.email} onChange={(v) => { patch("store", { email: v }); setErrors((e) => ({ ...e, email: "" })); }} error={errors.email} />
                  <Field label="Support phone" value={s.store.phone} onChange={(v) => patch("store", { phone: v })} />
                  <SelectField label="Default store currency" value={s.store.currency} onChange={(v) => patch("store", { currency: v })} options={currencyOptions} hint="Prices across the store are converted into this currency." />
                  <Field label="Business address" span value={s.store.address} onChange={(v) => { patch("store", { address: v }); setErrors((e) => ({ ...e, address: "" })); }} error={errors.address} />
                  <label className="sm:col-span-2">
                    <span className="field-label">Store description</span>
                    <textarea rows={3} value={s.store.description} onChange={(e) => patch("store", { description: e.target.value })} className="field resize-none !rounded-xl text-[12.5px]" />
                    <span className="mt-1 block text-[10.5px] font-medium text-muted">Used in your storefront meta description and order emails.</span>
                  </label>
                  <SelectField label="Timezone" value={s.store.timezone} onChange={(v) => patch("store", { timezone: v })} options={["America/New_York (ET)", "America/Los_Angeles (PT)", "Europe/London (GMT)", "Europe/Paris (CET)", "Africa/Lagos (WAT)", "Asia/Tokyo (JST)"].map((v) => ({ value: v, label: v }))} />
                  <Field label="Order ID prefix" value={s.store.orderPrefix} onChange={(v) => patch("store", { orderPrefix: v.toUpperCase().slice(0, 4) })} hint="Example: YM-48213 · POS-1042" />
                </div>
              </Panel>
              <Panel title="Checkout & orders" subtitle="Core rules for your native YokaMart checkout." icon={ShoppingBag}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField label="Guest checkout" value={s.woo.guestCheckout ? "on" : "off"} onChange={(v) => patch("woo", { guestCheckout: v === "on" })} options={[{ value: "on", label: "Enabled — no account required" }, { value: "off", label: "Disabled — account required" }]} />
                  <SelectField label="Account creation" value={s.woo.accountCreation ? "auto" : "manual"} onChange={(v) => patch("woo", { accountCreation: v === "auto" })} options={[{ value: "auto", label: "Automatic after first order" }, { value: "manual", label: "Manual — customer opts in" }]} />
                  <SelectField label="Coupon codes" value={s.woo.coupons ? "on" : "off"} onChange={(v) => patch("woo", { coupons: v === "on" })} options={[{ value: "on", label: "Enabled — WELCOME15, YOKA10" }, { value: "off", label: "Disabled" }]} />
                  <SelectField label="Abandoned bag reminders" value={s.notifications.abandonedBag ? "on" : "off"} onChange={(v) => patch("notifications", { abandonedBag: v === "on" })} options={[{ value: "on", label: "Send after 2 hours" }, { value: "off", label: "Off" }]} />
                </div>
              </Panel>
            </>
          ) : null}

          {tab === "appearance" ? (
            <>
              <Panel title="Interface settings" subtitle="Tune the YokaMart workspace to your taste." icon={Sparkles}>
                <div className="space-y-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="field-label !mb-0">Accent colour</p>
                      <button
                        type="button"
                        onClick={() => patch("ui", { accent: DEFAULT_ACCENT_ID })}
                        disabled={s.ui.accent === DEFAULT_ACCENT_ID}
                        className="text-[10px] font-extrabold text-brand transition-colors duration-200 hover:text-brand-deep disabled:cursor-default disabled:text-muted disabled:opacity-60"
                      >
                        Reset to Emerald
                      </button>
                    </div>
                    <p className="mt-1 mb-2.5 text-[10.5px] font-medium text-muted">
                      {ACCENTS.length} theme colours &middot; updates the header logo, buttons, surfaces and accents across the whole site. Emerald is the default.
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-4" role="group" aria-label="Accent colour">
                      {ACCENTS.map((a) => {
                        const active = s.ui.accent === a.id;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => patch("ui", { accent: a.id })}
                            aria-pressed={active}
                            className={cn(
                              "flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-colors duration-200",
                              active
                                ? "border-brand bg-lilac/55 text-brand-deep"
                                : "border-line bg-paper/50 text-ink-soft hover:border-brand/30 hover:bg-white",
                            )}
                          >
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                              style={{ backgroundColor: a.brand }}
                            >
                              {active ? <Check className="h-3.5 w-3.5 text-white" strokeWidth={3.4} /> : null}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[11.5px] leading-tight font-extrabold">{a.label}</span>
                              <span className="mt-0.5 block text-[9px] font-bold tracking-[0.05em] text-muted uppercase">
                                {a.id === DEFAULT_ACCENT_ID ? "Default" : a.brand}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div><p className="field-label">Workspace theme</p><Segmented value={s.ui.theme} onChange={(v) => patch("ui", { theme: v })} options={[{ value: "light", label: "Crisp" }, { value: "warm", label: "Warm pearl" }, { value: "system", label: "System" }]} /></div>
                    <div><p className="field-label">Density</p><Segmented value={s.ui.density} onChange={(v) => patch("ui", { density: v })} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} /></div>
                    <div><p className="field-label">Corner radius</p><Segmented value={s.ui.radius} onChange={(v) => patch("ui", { radius: v })} options={[{ value: "rounded", label: "Rounded" }, { value: "soft", label: "Soft" }, { value: "sharp", label: "Sharp" }]} /></div>
                    <div><p className="field-label">Sidebar density</p><Segmented value={s.ui.sidebar} onChange={(v) => patch("ui", { sidebar: v })} options={[{ value: "expanded", label: "Expanded" }, { value: "compact", label: "Compact" }]} /></div>
                  </div>
                  <div className="divide-y divide-line border-t border-line pt-2">
                    <ToggleRow title="Show announcement bar" copy="Display the delivery and promo strip above the storefront header." checked={s.ui.showAnnouncement} onChange={(v) => patch("ui", { showAnnouncement: v })} />
                    <ToggleRow title="Reduce motion" copy="Use gentler transitions for page changes, drawers and hover effects." checked={s.ui.reduceMotion} onChange={(v) => patch("ui", { reduceMotion: v })} />
                  </div>
                </div>
              </Panel>
              <Panel title="Live preview" subtitle="Save changes to apply this accent, surface type and radius across the entire site." icon={LayoutGrid}>
                <div className={cn("border border-line transition-all duration-300", radiusClass, pad)} style={{ background: s.ui.theme === "light" ? "#ffffff" : s.ui.theme === "system" ? "#f4f5f7" : "#fbf8f2" }}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center text-white" style={{ backgroundColor: accent.brand, borderRadius: s.ui.radius === "rounded" ? 12 : s.ui.radius === "soft" ? 10 : 6 }}><Store className="h-4 w-4" /></span>
                      <div><p className="text-xs font-extrabold text-ink">{s.store.name || "YokaMart"} workspace</p><p className="text-[10px] font-semibold text-muted">Accent · {accent.label} · {s.ui.density}</p></div>
                    </div>
                    <span className={cn("px-3.5 py-2 text-[11px] font-extrabold text-white", btnRadius)} style={{ backgroundColor: accent.brand }}>New product</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2.5">
                    {["Revenue", "Orders", "Conversion"].map((l, i) => (
                      <div key={l} className={cn("border border-line/70 bg-white/85", radiusClass, s.ui.density === "compact" ? "p-2.5" : "p-3")}>
                        <p className="text-[9.5px] font-bold text-muted">{l}</p>
                        <p className="mt-0.5 text-base font-extrabold tracking-[-0.02em]" style={{ color: i === 0 ? accent.deep : "#191725" }}>{i === 0 ? "$59,310" : i === 1 ? "1,284" : "3.84%"}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </Panel>
            </>
          ) : null}

          {tab === "currencies" ? (
            <>
              <Panel title="Currency display" subtitle="How prices are formatted and converted for shoppers." icon={Globe}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField label="Storefront currency" value={s.store.currency} onChange={(v) => patch("store", { currency: v })} options={currencyOptions} hint="Prices across the site are converted from USD into this currency using the rates below." />
                  <SelectField label="Price rounding" value={s.currencies.rounding} onChange={(v) => patch("currencies", { rounding: v as SettingsState["currencies"]["rounding"] })} options={[{ value: "none", label: "No rounding — exact conversion" }, { value: "nearest", label: "Round to nearest whole unit" }, { value: "ninetyNine", label: "End prices in .99" }]} />
                  <div><p className="field-label">Symbol position</p><Segmented value={s.currencies.position} onChange={(v) => patch("currencies", { position: v })} options={[{ value: "before", label: "$129.00" }, { value: "after", label: "129.00 $" }]} /></div>
                  <div><p className="field-label">Decimal places</p><Segmented value={s.currencies.decimals} onChange={(v) => patch("currencies", { decimals: v })} options={[{ value: "2", label: "2 decimals" }, { value: "0", label: "Whole numbers" }]} /></div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-paper px-4 py-3">
                  <div>
                    <p className="text-[10px] font-extrabold tracking-[0.12em] text-muted uppercase">Storefront preview</p>
                    <p className="mt-0.5 text-[10.5px] font-medium text-muted">1 USD = {activeCurrencyRow?.rate ?? "1.00"} {activeCurrencyRow?.code}</p>
                  </div>
                  <p className="text-sm font-extrabold text-ink">$100.00 → {currencyPreview}</p>
                </div>
                <div className="mt-4 border-t border-line pt-2">
                  <ToggleRow title="Auto-switch currency by location" copy="Show prices in the visitor's local currency using the rates below. Shoppers can always switch manually." checked={s.currencies.autoSwitch} onChange={(v) => patch("currencies", { autoSwitch: v })} />
                </div>
              </Panel>
              <Panel title="Enabled currencies" subtitle="Toggle currencies and fine-tune exchange rates." icon={Banknote} right={<span className="rounded-full bg-paper px-3 py-1.5 text-[10.5px] font-extrabold text-muted">{s.currencies.rows.filter((r) => r.enabled || r.code === s.store.currency).length} active</span>}>
                <div className="space-y-2.5">{s.currencies.rows.map(currencyRow)}</div>
                <p className="mt-4 rounded-2xl bg-paper px-4 py-3 text-[10.5px] leading-relaxed font-medium text-muted">Rates are managed manually in this demo. In production they can sync from an exchange-rate provider every hour.</p>
              </Panel>
            </>
          ) : null}

          {tab === "pos" ? (
            <>
              <Panel title="Point of Sale" subtitle="Sell in person at pop-ups, markets and your Brooklyn studio." icon={ShoppingBag} right={<span className={cn("pill", s.pos.enabled ? "bg-mint text-emerald-700" : "bg-mist text-muted")}>{s.pos.enabled ? "POS active" : "POS off"}</span>}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Outlet name" value={s.pos.outlet} onChange={(v) => patch("pos", { outlet: v })} />
                  <Field label="Receipt prefix" value={s.pos.receiptPrefix} onChange={(v) => patch("pos", { receiptPrefix: v.toUpperCase().slice(0, 6) })} hint={`${s.pos.receiptPrefix || "POS-"}1042`} />
                  <div><p className="field-label">Default payment</p><Segmented value={s.pos.defaultPayment} onChange={(v) => patch("pos", { defaultPayment: v })} options={[{ value: "card", label: "Card" }, { value: "cash", label: "Cash" }, { value: "split", label: "Split" }]} /></div>
                  <SelectField label="Receipt paper" value={s.pos.paper} onChange={(v) => patch("pos", { paper: v as "80mm" | "58mm" })} options={[{ value: "80mm", label: "80 mm thermal roll" }, { value: "58mm", label: "58 mm thermal roll" }]} hint="Printer is auto-detected over USB or Bluetooth." />
                </div>
                <div className="mt-4 divide-y divide-line border-t border-line pt-2">
                  <ToggleRow title="Enable Point of Sale" copy="Show POS outlets, staff PINs and in-person receipts in the workspace." checked={s.pos.enabled} onChange={(v) => patch("pos", { enabled: v })} />
                  <ToggleRow title="Cash drawer" copy="Open the connected drawer when a cash payment is completed." checked={s.pos.cashDrawer} onChange={(v) => patch("pos", { cashDrawer: v })} />
                  <ToggleRow title="Barcode scanner" copy="Accept USB and Bluetooth scanners for products and order pickup." checked={s.pos.barcode} onChange={(v) => patch("pos", { barcode: v })} />
                  <ToggleRow title="Offline mode" copy="Keep taking payments when the connection drops and sync when you're back." checked={s.pos.offline} onChange={(v) => patch("pos", { offline: v })} />
                  <ToggleRow title="Auto-print receipts" copy="Print a receipt as soon as a sale is completed." checked={s.pos.autoPrint} onChange={(v) => patch("pos", { autoPrint: v })} />
                  <ToggleRow title="Low-stock warning at till" copy="Alert staff when an in-person sale drops stock below 5 units." checked={s.pos.lowStockAlert} onChange={(v) => patch("pos", { lowStockAlert: v })} />
                </div>
              </Panel>
              <div className="grid gap-3 sm:grid-cols-3">
                {[{ l: "Today's POS sales", v: "$1,284", n: "18 transactions" }, { l: "Active outlet", v: s.pos.outlet, n: "Brooklyn, NY" }, { l: "Next payout", v: money(8420), n: "Monday, Dec 21" }].map((x) => (
                  <div key={x.l} className="rounded-[22px] border border-[#efede6] bg-white p-4"><p className="text-[10px] font-bold text-muted">{x.l}</p><p className="mt-1 truncate text-lg font-extrabold tracking-[-0.02em] text-ink">{x.v}</p><p className="mt-0.5 text-[10px] font-medium text-muted">{x.n}</p></div>
                ))}
              </div>
            </>
          ) : null}

          {tab === "astra" ? (
            <>
              <Panel title="Astra storefront theme" subtitle="Header, layout and product card controls for your storefront." icon={LayoutGrid} right={<span className="rounded-full bg-paper px-3 py-1.5 text-[10.5px] font-extrabold text-muted">Astra · child theme</span>}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField label="Theme preset" value={s.astra.preset} onChange={(v) => patch("astra", { preset: v })} options={[{ value: "astra", label: "Astra — default" }, { value: "astra-editorial", label: "Astra — editorial" }, { value: "astra-minimal", label: "Astra — minimal" }]} />
                  <SelectField label="Container layout" value={s.astra.container} onChange={(v) => patch("astra", { container: v as SettingsState["astra"]["container"] })} options={[{ value: "contained", label: "Contained — 1640 px" }, { value: "boxed", label: "Boxed — 1240 px" }, { value: "full", label: "Full width — fluid" }]} />
                  <SelectField label="Header layout" value={s.astra.header} onChange={(v) => patch("astra", { header: v as SettingsState["astra"]["header"] })} options={[{ value: "left", label: "Logo left · menu center" }, { value: "center", label: "Logo centered · menu below" }, { value: "split", label: "Split menu · logo center" }]} />
                  <SelectField label="Shop sidebar" value={s.astra.sidebar} onChange={(v) => patch("astra", { sidebar: v as SettingsState["astra"]["sidebar"] })} options={[{ value: "none", label: "No sidebar" }, { value: "left", label: "Left sidebar" }, { value: "right", label: "Right sidebar" }]} />
                  <div><p className="field-label">Shop grid columns</p><Segmented value={s.astra.columns} onChange={(v) => patch("astra", { columns: v })} options={[{ value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4" }]} /></div>
                  <Field label="Products per page" value={s.astra.perPage} onChange={(v) => patch("astra", { perPage: v.replace(/[^0-9]/g, "").slice(0, 3) })} hint="Used by the shop archive and Load more." />
                  <SelectField label="Sale badge style" value={s.astra.saleBadge} onChange={(v) => patch("astra", { saleBadge: v as SettingsState["astra"]["saleBadge"] })} options={[{ value: "both", label: "Badge + percentage" }, { value: "percent", label: "Percentage only" }, { value: "text", label: "“Sale” text only" }]} />
                  <SelectField label="Typography scale" value={s.astra.typography} onChange={(v) => patch("astra", { typography: v as SettingsState["astra"]["typography"] })} options={[{ value: "compact", label: "Compact" }, { value: "balanced", label: "Balanced — default" }, { value: "expressive", label: "Expressive" }]} />
                  <SelectField label="Button shape" value={s.astra.buttonShape} onChange={(v) => patch("astra", { buttonShape: v as SettingsState["astra"]["buttonShape"] })} options={[{ value: "pill", label: "Pill" }, { value: "rounded", label: "Rounded" }, { value: "square", label: "Square" }]} span />
                </div>
                <div className="mt-4 divide-y divide-line border-t border-line pt-2">
                  <ToggleRow title="Sticky add-to-cart bar" copy="Keep Add to cart visible while scrolling on product pages." checked={s.astra.stickyAddToCart} onChange={(v) => patch("astra", { stickyAddToCart: v })} />
                  <ToggleRow title="Quick view" copy="Open a product preview modal from shop cards." checked={s.astra.quickView} onChange={(v) => patch("astra", { quickView: v })} />
                  <ToggleRow title="Wishlist heart" copy="Show the favourites heart on product cards and product pages." checked={s.astra.wishlist} onChange={(v) => patch("astra", { wishlist: v })} />
                  <ToggleRow title="Breadcrumbs" copy="Show Home / Shop / Category / Product trails." checked={s.astra.breadcrumbs} onChange={(v) => patch("astra", { breadcrumbs: v })} />
                </div>
              </Panel>
              <Panel title="Layout preview" subtitle="Columns and button shape update as you adjust the theme." icon={Sparkles}>
                <div className="rounded-[22px] border border-line bg-paper p-4">
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2.5">
                    <span className="text-[11px] font-extrabold text-brand-deep">yokamart.</span>
                    <div className="hidden gap-3 text-[10px] font-bold text-muted sm:flex"><span>Shop</span><span>New in</span><span>Tech</span><span>Deals</span></div>
                    <span className={cn("px-3 py-1.5 text-[10px] font-extrabold text-white", btnRadius)} style={{ backgroundColor: accent.brand }}>Cart</span>
                  </div>
                  <div className="mt-3 grid gap-2.5" style={{ gridTemplateColumns: `repeat(${astraCols}, minmax(0, 1fr))` }}>
                    {["Pulse Headphones", "Halo Watch", "Drift Runner", "Form Chair"].slice(0, astraCols + 1).slice(0, astraCols).map((name, i) => (
                      <div key={name} className="rounded-2xl bg-white p-2.5">
                        <div className="aspect-square w-full rounded-xl bg-mist" style={{ background: ["#f2ede4", "#e8e3f6", "#e3efe8", "#f6e7dd"][i % 4] }} />
                        <p className="mt-2 truncate text-[10.5px] font-extrabold text-ink">{name}</p>
                        <span className={cn("mt-1.5 inline-block px-2.5 py-1 text-[9px] font-extrabold text-white", btnRadius)} style={{ backgroundColor: accent.brand }}>Add to cart</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Panel>
            </>
          ) : null}

          {tab === "payments" ? (
            <>
              <Panel title="Payment methods" subtitle="Choose how customers can pay at checkout." icon={CreditCard} right={<span className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-[10.5px] font-extrabold text-ink-soft"><Lock className="h-3 w-3 text-brand" />YokaPay · encrypted</span>}>
                <div className="divide-y divide-line">
                  <ToggleRow title="Credit & debit cards" copy="Visa, Mastercard and American Express via secure hosted fields." checked={s.payments.cards} onChange={(v) => patch("payments", { cards: v })} />
                  <ToggleRow title="Digital wallets" copy="Apple Pay and Google Pay for one-tap express checkout." checked={s.payments.wallets} onChange={(v) => patch("payments", { wallets: v })} />
                  <ToggleRow title="Buy Now, Pay Later" copy="Four interest-free instalments powered by your BNPL provider." checked={s.payments.bnpl} onChange={(v) => patch("payments", { bnpl: v })} />
                  <ToggleRow title="Cash on delivery" copy="Let customers pay the courier when their order arrives." checked={s.payments.cod} onChange={(v) => patch("payments", { cod: v })} />
                </div>
              </Panel>
              <Panel title="Capture, security & payouts" subtitle="Advanced payment behaviour for your own store." icon={Wallet}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><p className="field-label">Capture method</p><Segmented value={s.payments.capture} onChange={(v) => patch("payments", { capture: v })} options={[{ value: "auto", label: "Automatic" }, { value: "manual", label: "Manual" }]} /></div>
                  <SelectField label="Payout schedule" value={s.payments.payoutSchedule} onChange={(v) => patch("payments", { payoutSchedule: v })} options={[{ value: "daily", label: "Daily · rolling 2 days" }, { value: "weekly", label: "Weekly · every Monday" }, { value: "monthly", label: "Monthly · 1st" }]} />
                  <Field label="Statement descriptor" value={s.payments.statementDescriptor} onChange={(v) => { patch("payments", { statementDescriptor: v.toUpperCase().slice(0, 22) }); setErrors((e) => ({ ...e, descriptor: "" })); }} error={errors.descriptor} hint="Appears on customer bank statements (3–22 characters)." />
                  <div className="sm:col-span-2"><ToggleRow title="3-D Secure authentication" copy="Ask card issuers to verify high-risk or high-value payments." checked={s.payments.threeDS} onChange={(v) => patch("payments", { threeDS: v })} /></div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-paper px-4 py-3.5">
                  <div><p className="text-xs font-extrabold text-ink">Next payout {money(8420)} · Dec 21</p><p className="mt-0.5 text-[10.5px] font-medium text-muted">Bank account ending 4821 · {s.payments.payoutSchedule} schedule</p></div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1.5 text-[10.5px] font-extrabold text-emerald-700"><ShieldCheck className="h-3.5 w-3.5" />PCI-ready flow</span>
                    <button
                      type="button"
                      onClick={sendPayoutConfirmation}
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-[10.5px] font-extrabold text-white transition hover:brightness-105"
                    >
                      <Banknote className="h-3.5 w-3.5" /> Send payout now
                    </button>
                  </div>
                </div>
              </Panel>
            </>
          ) : null}

          {tab === "notifications" ? (
            <>
              <Panel title="Workspace alerts" subtitle="Know what matters without living in the dashboard." icon={Bell}>
                <div className="divide-y divide-line">
                  <ToggleRow title="New orders" copy="Email and push alert the moment an order is paid." checked={s.notifications.newOrder} onChange={(v) => patch("notifications", { newOrder: v })} />
                  <ToggleRow title="Low stock alerts" copy="Warn me when any active product drops to 10 units or fewer." checked={s.notifications.lowStock} onChange={(v) => patch("notifications", { lowStock: v })} />
                  <ToggleRow title="Payout confirmations" copy="A summary each time funds are sent to your bank." checked={s.notifications.payouts} onChange={(v) => patch("notifications", { payouts: v })} />
                  <ToggleRow title="Weekly performance digest" copy="Monday morning recap of revenue, orders and top products." checked={s.notifications.weekly} onChange={(v) => patch("notifications", { weekly: v })} />
                  <ToggleRow title="Abandoned bag reminders" copy="Nudge shoppers who left something behind after two hours." checked={s.notifications.abandonedBag} onChange={(v) => patch("notifications", { abandonedBag: v })} />
                </div>
              </Panel>
              <Panel title="Customer emails" subtitle="Branding for order confirmations, shipping updates and receipts." icon={ExternalLink}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Sender name" value={s.notifications.senderName} onChange={(v) => patch("notifications", { senderName: v })} />
                  <Field label="Reply-to address" value={s.notifications.replyTo} onChange={(v) => patch("notifications", { replyTo: v })} />
                  <div className="sm:col-span-2"><ToggleRow title="Order & shipping emails" copy="Send receipts, delivery updates and tracking links to customers." checked={s.notifications.customerEmails} onChange={(v) => patch("notifications", { customerEmails: v })} /></div>
                </div>
              </Panel>
            </>
          ) : null}

          {tab === "marquee" ? (
            <>
              <Panel title="Home-page marquee" subtitle="The scrolling announcement ticker on the storefront home page. Edit the text, add new items, choose icons and control the pace." icon={Megaphone} right={<span className={cn("pill", s.marquee.enabled ? "bg-mint text-emerald-700" : "bg-mist text-muted")}><span className={cn("h-1.5 w-1.5 rounded-full", s.marquee.enabled ? "bg-emerald-500" : "bg-muted")} />{s.marquee.enabled ? "Visible on home" : "Hidden"}</span>}>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div><p className="field-label">Ticker visibility</p><Toggle checked={s.marquee.enabled} onChange={(v) => patchMarquee({ enabled: v })} label="Show home marquee" /></div>
                  <div><p className="field-label">Scroll speed</p><Segmented value={s.marquee.speed} onChange={(v) => patchMarquee({ speed: v as MarqueeSettings["speed"] })} options={[{ value: "slow", label: "Slow" }, { value: "normal", label: "Normal" }, { value: "fast", label: "Fast" }]} /></div>
                  <SelectField label="Separator icon" value={s.marquee.separator} onChange={(v) => patchMarquee({ separator: v })} options={MARQUEE_SEPARATOR_OPTIONS.map((item) => ({ value: item.id, label: item.label }))} />
                </div>
                <div className="mt-4 overflow-hidden rounded-[20px] bg-[var(--ui-night)] px-3 py-3.5 text-white">
                  <p className="mb-2 px-1 text-[9.5px] font-extrabold tracking-[0.16em] text-white/45 uppercase">Live preview</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    {s.marquee.items.slice(0, 5).map((item, index) => (
                      <span key={item.id} className="inline-flex items-center gap-2">
                        {item.style === "accent" ? (
                          <span className="marquee-accent-text inline-flex items-center gap-1.5 font-serif text-[17px] leading-none italic"><MarqueeIcon name={item.icon} className="h-4 w-4" />{item.text || "Untitled"}</span>
                        ) : item.style === "code" ? (
                          <span className="marquee-pill inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-extrabold tracking-[0.1em] uppercase"><MarqueeIcon name={item.icon} className="h-3.5 w-3.5" />{item.text || "Untitled"}</span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.12em] text-white/80 uppercase"><MarqueeIcon name={item.icon} className="h-3.5 w-3.5" />{item.text || "Untitled"}</span>
                        )}
                        {index < Math.min(s.marquee.items.length, 5) - 1 ? (
                          <span className="marquee-star-svg inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/10">
                            {s.marquee.separator === "star" || !s.marquee.separator ? <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor" aria-hidden="true"><path d="M12 1.8c.72 5.86 4.34 9.48 10.2 10.2-5.86.72-9.48 4.34-10.2 10.2C11.28 16.34 7.66 12.72 1.8 12 7.66 11.28 11.28 7.66 12 1.8Z" /></svg> : <MarqueeIcon name={s.marquee.separator} className="h-3 w-3" />}
                          </span>
                        ) : null}
                      </span>
                    ))}
                  </div>
                </div>
              </Panel>
              <Panel title="Marquee items" subtitle="Reorder, edit or remove ticker lines. Use the icon picker to change what appears beside each message." icon={Sparkles} right={<span className="rounded-full bg-paper px-3 py-1.5 text-[10.5px] font-extrabold text-muted">{s.marquee.items.length} {s.marquee.items.length === 1 ? "item" : "items"}</span>}>
                <div className="space-y-2.5">
                  {s.marquee.items.map((item, index) => (
                    <div key={item.id} className="rounded-[20px] border border-line bg-paper/50 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-lilac text-[10px] font-extrabold text-brand-deep">{String(index + 1).padStart(2, "0")}</span>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-brand-deep"><MarqueeIcon name={item.icon} className="h-4 w-4" /></span>
                        <input value={item.text} onChange={(event) => updateMarqueeItem(item.id, { text: event.target.value })} aria-label={`Marquee item ${index + 1} text`} placeholder="Announcement text…" className="field !h-10 min-w-[180px] flex-1 !rounded-xl !py-2 text-[12.5px] font-semibold" />
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => moveMarqueeItem(item.id, -1)} disabled={index === 0} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:border-brand/30 hover:text-brand disabled:opacity-35" aria-label={`Move item ${index + 1} up`}><ArrowUp className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => moveMarqueeItem(item.id, 1)} disabled={index === s.marquee.items.length - 1} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:border-brand/30 hover:text-brand disabled:opacity-35" aria-label={`Move item ${index + 1} down`}><ArrowDown className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => removeMarqueeItem(item.id)} disabled={s.marquee.items.length <= 1} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-500 disabled:opacity-35" aria-label={`Remove marquee item ${index + 1}`}><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>
                      <div className="mt-2.5 grid gap-2 sm:grid-cols-[170px_170px_minmax(0,1fr)]">
                        <AdminSelect ariaLabel={`Icon for marquee item ${index + 1}`} size="sm" value={item.icon} onChange={(value) => updateMarqueeItem(item.id, { icon: value })} options={[{ value: "", label: "No icon" }, ...MARQUEE_ICON_OPTIONS.map((option) => ({ value: option.id, label: option.label }))]} />
                        <AdminSelect ariaLabel={`Style for marquee item ${index + 1}`} size="sm" value={item.style} onChange={(value) => updateMarqueeItem(item.id, { style: value as MarqueeItem["style"] })} options={[{ value: "default", label: "Bold ticker text" }, { value: "accent", label: "Accent script" }, { value: "code", label: "Promo pill" }]} />
                        <div className="flex items-center justify-end text-[10px] font-semibold text-muted">Saved with Settings · applies live</div>
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={addMarqueeItem} className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-dashed border-line bg-white px-4 py-2.5 text-[11px] font-extrabold text-ink-soft transition hover:border-brand/40 hover:text-brand"><Plus className="h-3.5 w-3.5" />Add marquee item</button>
              </Panel>
            </>
          ) : null}

          <div className="flex flex-col-reverse gap-3 rounded-[24px] border border-[#efede6] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-[10.5px] leading-relaxed font-medium text-muted"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />Changes save to this browser for the demo. Every tab shares one Save button.</p>
            <button type="button" onClick={save} className="btn-solid inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xs font-extrabold text-white transition hover:brightness-105"><Save className="h-4 w-4" />Save changes</button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[#efede6] bg-white/70 px-4 py-3.5 lg:ml-[268px]">
        <p className="text-[11px] leading-relaxed font-medium text-muted"><span className="font-extrabold text-ink-soft">Demo data:</span> reset your local bag, favourites, channel connections and settings.</p>
        <button type="button" onClick={resetDemo} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[10.5px] font-extrabold text-ink-soft transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600">Reset demo data</button>
      </div>
    </div>
  );
}
