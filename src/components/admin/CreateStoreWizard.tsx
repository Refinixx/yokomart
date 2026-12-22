"use client";

/* eslint-disable react-hooks/set-state-in-effect -- demo draft hydrates from localStorage after mount */

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Crown,
  Globe,
  LayoutGrid,
  LoaderCircle,
  Palette,
  Package,
  Percent,
  Rocket,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Truck,
  Upload,
  Users,
} from "lucide-react";
import AdminSelect from "@/components/admin/AdminSelect";
import StorefrontCustomizer from "@/components/admin/StorefrontCustomizer";
import { Toggle } from "@/components/admin/ui";
import Logo, { isThemeWordmark } from "@/components/brand/Logo";
import { useStore } from "@/components/providers/StoreProvider";
import { PRODUCTS } from "@/lib/products";
import { triggerEmail } from "@/lib/email-trigger";
import { cn } from "@/lib/format";
import { useCurrency } from "@/lib/use-currency";
import { ACCENT_IDS, ACCENT_THEMES, SETTINGS_SAVED_EVENT } from "@/lib/theme";
import { SETTINGS_STORAGE_KEY, loadSettings } from "@/lib/settings";
import { loadStorefrontConfig, saveStorefrontConfig } from "@/lib/storefront";
import {
  getActiveStoreAccount,
  syncActiveStoreAccount,
} from "@/lib/stores";
import {
  PLAN_PRICING,
  planPrice,
  loadVendorStore,
  saveVendorStore,
  useVendorStore,
  type VendorStore,
} from "@/lib/vendor-store";

const DRAFT_KEY = "yokomart.store-draft.v1";

const ACCENT_OPTIONS = ACCENT_IDS.map((id) => {
  const theme = ACCENT_THEMES[id];
  return { id, label: theme.label, hex: theme.brand, soft: theme.tint };
});

const PAYMENT_OPTIONS = [
  { id: "cards", label: "Cards & debit", copy: "Visa, Mastercard, Verve" },
  { id: "wallets", label: "Digital wallets", copy: "PayPal & mobile wallets" },
  { id: "transfer", label: "Bank transfer", copy: "Instant transfer at checkout" },
  { id: "bnpl", label: "Buy Now, Pay Later", copy: "Four interest-free payments" },
  { id: "cod", label: "Pay on delivery", copy: "Cash or POS at the door" },
];

const HANDLING_OPTIONS = [
  "Same day — order before 2pm WAT",
  "Next business day",
  "1–2 business days",
];

const CATEGORY_OPTIONS = ["Fashion & merch", "Tech & gadgets", "Beauty & care", "Home & living", "Food & drinks", "Everything"];

const DEMO_DRAFT: VendorStore = {
  id: "store-yokamart",
  name: "YokaMart",
  handle: "yokamart",
  tagline: "Good design. Good prices. All in one place.",
  description:
    "YokaMart is the flagship store and marketplace for considered tech, audio, fashion and home essentials ? curated in Lagos and delivered across all 36 states + FCT.",
  category: "Everything",
  supportEmail: "hello@yokamart.com",
  phone: "+234 801 234 5678",
  city: "Lagos, Nigeria",
  accent: "emerald",
  logoUrl: "/logo/yokomart-wordmark.svg",
  logoHeight: 40,
  products: ["p-01", "p-02", "p-03", "p-06", "p-10", "p-12", "p-14", "p-22"],
  plan: "pro",
  billingCycle: "monthly",
  deliveryMode: "network",
  pickupEnabled: true,
  handlingTime: "Same day — order before 2pm WAT",
  standardFee: 3.5,
  expressFee: 6.5,
  payments: ["cards", "wallets", "transfer"],
  bank: { bankName: "YokaPay Demo Bank", accountName: "YokaMart", accountNumber: "0123456789" },
  launchedAt: "",
};

const STEPS = [
  { id: "identity", label: "Identity", hint: "Name, handle & story", icon: Store },
  { id: "brand", label: "Brand", hint: "Logo, colour & tone", icon: Palette },
  { id: "products", label: "Products", hint: "Pick your first drops", icon: Package },
  { id: "storefront", label: "Storefront", hint: "Header, footer & mobile", icon: LayoutGrid },
  { id: "delivery", label: "Delivery & pay", hint: "Shipping & payouts", icon: Truck },
  { id: "launch", label: "Launch", hint: "Review & go live", icon: Rocket },
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  span,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  span?: boolean;
  type?: string;
}) {
  return (
    <label className={cn("block", span && "sm:col-span-2")}>
      <span className="field-label">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="field !h-11 !rounded-xl !py-2.5 text-[12.5px]"
      />
      {hint ? <span className="mt-1 block text-[10.5px] font-medium text-muted">{hint}</span> : null}
    </label>
  );
}

export default function CreateStoreWizard() {
  const { pushToast } = useStore();
  useCurrency();
  const savedStore = useVendorStore();
  const router = useRouter();
  const [fromProfile, setFromProfile] = useState(false);
  const [draft, setDraft] = useState<VendorStore>(DEMO_DRAFT);
  const [step, setStep] = useState(0);
  const [maxVisited, setMaxVisited] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [launched, setLaunched] = useState<VendorStore | null>(null);
  const [agreed, setAgreed] = useState(true);
  const [productQuery, setProductQuery] = useState("");
  const [draftSavedAt, setDraftSavedAt] = useState("");
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFromProfile(new URLSearchParams(window.location.search).get("from") === "profile");
    let nextDraft: VendorStore | null = null;
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<VendorStore>;
        nextDraft = { ...DEMO_DRAFT, ...parsed, bank: { ...DEMO_DRAFT.bank, ...(parsed.bank ?? {}) } };
      }
    } catch {
      // Fall through to the active store account.
    }
    if (!nextDraft) {
      const activeAccount = getActiveStoreAccount();
      if (activeAccount) {
        nextDraft = {
          ...DEMO_DRAFT,
          ...activeAccount.store,
          bank: { ...DEMO_DRAFT.bank, ...(activeAccount.store.bank ?? {}) },
        };
      }
    }
    if (nextDraft) {
      // Active store account: start from their own identity, contact details and preferences.
      setDraft(nextDraft);
    }
    setHydrated(true);
  }, []);

  // Store-opening flow launched from the profile: after the success beat, land on the Merchant Studio dashboard.
  useEffect(() => {
    if (!launched || !fromProfile) return;
    const timer = window.setTimeout(() => router.push("/admin"), 3000);
    return () => window.clearTimeout(timer);
  }, [launched, fromProfile, router]);

  const patch = (value: Partial<VendorStore>) => setDraft((current) => ({ ...current, ...value }));
  const patchBank = (value: Partial<VendorStore["bank"]>) => setDraft((current) => ({ ...current, bank: { ...current.bank, ...value } }));
  const toggleProduct = (id: string) =>
    setDraft((current) => ({
      ...current,
      products: current.products.includes(id)
        ? current.products.filter((item) => item !== id)
        : [...current.products, id],
    }));
  const togglePayment = (id: string) =>
    setDraft((current) => ({
      ...current,
      payments: current.payments.includes(id)
        ? current.payments.filter((item) => item !== id)
        : [...current.payments, id],
    }));

  const accent = ACCENT_OPTIONS.find((item) => item.id === draft.accent) ?? ACCENT_OPTIONS[0];
  const selectedProducts = PRODUCTS.filter((product) => draft.products.includes(product.id));
  const filteredProducts = PRODUCTS.filter((product) =>
    [product.name, product.brand, product.category].join(" ").toLowerCase().includes(productQuery.trim().toLowerCase()),
  );
  const handlePreview = draft.handle || "your-store";

  const saveDraft = (silent = false) => {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // draft stays in memory
    }
    setDraftSavedAt(new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }));
    if (!silent) pushToast("Draft saved", "Your demo store setup is saved in this browser.", "success");
  };

  const canContinue = step === 0 ? Boolean(draft.name.trim() && draft.handle.trim()) : true;

  const goNext = () => {
    if (!canContinue) {
      pushToast("Add your store details", "Give your store a name and handle before continuing.", "error");
      return;
    }
    saveDraft(true);
    const next = Math.min(STEPS.length - 1, step + 1);
    setStep(next);
    setMaxVisited((current) => Math.max(current, next));
    window.scrollTo({ top: 120, behavior: "smooth" });
  };

  const goBack = () => {
    setStep((current) => Math.max(0, current - 1));
    window.scrollTo({ top: 120, behavior: "smooth" });
  };

  const goToStep = (index: number) => {
    if (index > maxVisited) return;
    setStep(index);
    window.scrollTo({ top: 120, behavior: "smooth" });
  };

  const onLogoFile = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast("Unsupported file", "Upload a PNG, JPG, WEBP or SVG logo.", "error");
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      pushToast("Logo is too large", "Keep your logo under 1.5 MB.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => patch({ logoUrl: String(reader.result || "") });
    reader.readAsDataURL(file);
  };

  const handleLaunch = () => {
    if (!draft.name.trim() || !draft.handle.trim()) {
      setStep(0);
      pushToast("Store details missing", "Add a store name and handle before launching.", "error");
      return;
    }
    if (draft.products.length === 0) {
      setStep(2);
      pushToast("Pick at least one product", "Choose products for your first drop.", "error");
      return;
    }
    if (!agreed) {
      pushToast("Accept the seller terms", "Tick the box to confirm you agree to the marketplace terms.", "error");
      return;
    }
    const store: VendorStore = {
      ...draft,
      id: draft.id || `store-${slugify(draft.handle)}`,
      handle: slugify(draft.handle),
      launchedAt: new Date().toISOString(),
    };
    const previousAccount = getActiveStoreAccount();
    saveVendorStore(store);
    syncActiveStoreAccount(store);

    const ownerAccount = previousAccount ?? getActiveStoreAccount();
    const ownerEmail = ownerAccount?.owner.email?.trim();
    const ownerName = ownerAccount?.owner.fullName?.trim() || "Store owner";
    const origin = typeof window !== "undefined" ? window.location.origin : "https://yokamart.com";
    const pricing = planPrice(store.plan, store.billingCycle);
    if (ownerEmail) {
      triggerEmail("store_launched", ownerEmail, {
        toName: ownerName,
        storeId: store.id,
        vars: {
          appUrl: origin,
          firstName: ownerName.split(/\s+/)[0],
          customerName: ownerName,
          email: ownerEmail,
          storeName: store.name,
          storeHandle: store.handle,
          storefrontUrl: `${origin}/store/${store.handle}`,
          workspaceUrl: `${origin}/admin?store=${store.id}`,
          productCount: store.products.length,
          planName: PLAN_PRICING[store.plan].name,
          billingCycle: store.billingCycle === "yearly" ? "Yearly · 20% off" : "Monthly",
        },
        source: "store-builder-launch",
      });
      const planChanged = Boolean(
        previousAccount &&
          (previousAccount.store.plan !== store.plan || previousAccount.store.billingCycle !== store.billingCycle),
      );
      if (planChanged) {
        const renewal = new Date();
        renewal.setMonth(renewal.getMonth() + (store.billingCycle === "yearly" ? 12 : 1));
        triggerEmail("plan_updated", ownerEmail, {
          toName: ownerName,
          storeId: store.id,
          vars: {
            appUrl: origin,
            firstName: ownerName.split(/\s+/)[0],
            customerName: ownerName,
            email: ownerEmail,
            storeName: store.name,
            workspaceUrl: `${origin}/admin?store=${store.id}`,
            planName: PLAN_PRICING[store.plan].name,
            planPrice: `${pricing.amountLabel}${store.billingCycle === "yearly" ? "/year" : "/month"}`,
            billingCycle: store.billingCycle === "yearly" ? "Yearly (20% off)" : "Monthly",
            renewalDate: renewal.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          },
          source: "store-builder-plan",
        });
      }
    }

    // Apply the chosen logo & accent to the live storefront.
    const storefront = loadStorefrontConfig();
    saveStorefrontConfig({
      ...storefront,
      brand: { ...storefront.brand, logoUrl: isThemeWordmark(store.logoUrl) ? "" : store.logoUrl, logoHeight: store.logoHeight },
    });
    try {
      const settings = loadSettings();
      const nextSettings = { ...settings, ui: { ...settings.ui, accent: store.accent } };
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(nextSettings));
      window.dispatchEvent(new CustomEvent(SETTINGS_SAVED_EVENT));
    } catch {
      // theme falls back gracefully
    }
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
    setLaunched(store);
    pushToast("Your Yoka Store is live", `${store.name} is ready — logo, accent and layout are applied.`, "success");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (launched) {
    return (
      <div className="space-y-5">
        <section className="gradient-brand-soft relative overflow-hidden rounded-[32px] border border-white/80 p-6 text-center md:p-10">
          <div className="pointer-events-none absolute -top-16 -left-12 h-52 w-52 rounded-full bg-white/50 blur-2xl" />
          <div className="pointer-events-none absolute -right-16 -bottom-20 h-64 w-64 rounded-full border border-brand/10" />
          <div className="pointer-events-none absolute top-10 right-[18%] h-20 w-20 rounded-full border border-brand/15" />
          <div className="relative mx-auto max-w-2xl">
            <span className="relative mx-auto flex h-20 min-w-[80px] max-w-[230px] items-center justify-center rounded-[26px] border-4 border-white bg-white px-5 shadow-[0_24px_50px_-22px_rgba(20,12,70,0.35)]">
              {launched.logoUrl && !isThemeWordmark(launched.logoUrl) ? (
                <Image src={launched.logoUrl} alt={`${launched.name} logo`} width={180} height={40} unoptimized className="h-9 w-auto max-w-[180px] object-contain" />
              ) : (
                <Logo href={null} color={accent.hex} className="h-9 max-w-[180px]" />
              )}
              <span className="absolute -right-2 -bottom-2 flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white ring-4 ring-white">
                <Check className="h-4 w-4" strokeWidth={3.4} />
              </span>
            </span>
            <span className="eyebrow-pill mt-5">Store live · Demo workspace</span>
            <h1 className="mt-3 text-[32px] leading-[1.02] font-extrabold tracking-[-0.045em] text-ink md:text-[42px]">
              {launched.name} is{" "}
              <span className="font-serif font-normal text-brand italic">open for business.</span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-[13px] leading-relaxed text-ink-soft/80">
              Your logo, accent colour, storefront layout and {selectedProducts.length} products are live. Customers can
              now discover your store at{" "}
              <span className="font-extrabold text-ink">yokamart.com/store/{launched.handle}</span>.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <Link href="/admin/integrations" className="btn-solid inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-xs font-extrabold text-white">
                Open Yoka Store dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/" className="inline-flex items-center gap-2 rounded-2xl border border-ink/10 bg-white px-5 py-3 text-xs font-extrabold text-ink transition hover:border-brand/30 hover:text-brand">
                <Globe className="h-4 w-4" />
                Visit storefront
              </Link>
              <button
                type="button"
                onClick={() => {
                  setLaunched(null);
                  setDraft({ ...DEMO_DRAFT, name: "My New Store", handle: "my-new-store", logoUrl: "", launchedAt: "" });
                  setStep(0);
                  setMaxVisited(0);
                }}
                className="inline-flex items-center gap-2 rounded-2xl border border-ink/10 bg-white/70 px-5 py-3 text-xs font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand"
              >
                <Sparkles className="h-4 w-4" />
                Build another store
              </button>
            </div>
            {fromProfile ? (
              <div className="mx-auto mt-5 flex max-w-md items-center gap-3 rounded-2xl border border-brand/15 bg-white/85 px-4 py-3 text-left">
                <LoaderCircle className="h-4 w-4 shrink-0 animate-spin text-brand" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-extrabold text-ink">Opening your Merchant Studio dashboard…</p>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-lilac">
                    <span className="block h-full w-2/3 animate-pulse rounded-full bg-brand" />
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: Palette, title: "Brand applied", copy: `Accent switched to ${accent.label}, logo updated across header and footer.` },
            { icon: LayoutGrid, title: "Storefront configured", copy: "Header, footer, mobile layout and home sections are saved." },
            { icon: CreditCard, title: "Ready for orders", copy: `${launched.payments.length} payment methods · ${launched.deliveryMode === "network" ? "YokaMart delivery zones" : "Own delivery"} enabled.` },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-[24px] border border-line bg-white p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <p className="mt-3 text-[13px] font-extrabold text-ink">{item.title}</p>
                <p className="mt-1 text-[11.5px] leading-relaxed font-medium text-muted">{item.copy}</p>
              </div>
            );
          })}
        </div>

      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Hero — mirrors the reference gradient panel used across auth and store onboarding */}
      <section className="rounded-[32px] border border-line/70 bg-white p-2.5 shadow-[0_34px_80px_-60px_rgba(12,44,34,0.4)]">
        <div
          className="relative overflow-hidden rounded-[25px] p-5 text-white md:p-7"
          style={{
            background:
              "linear-gradient(155deg, var(--brand-grad-2, #119373) 0%, var(--ui-brand, #0e7a5f) 46%, var(--ui-brand-deep, #0a5845) 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-white/15 blur-3xl" />
          <div className="pointer-events-none absolute top-16 -left-20 h-48 w-48 rounded-full bg-[var(--ui-accent-light)] opacity-20 blur-3xl" />
          <div className="pointer-events-none absolute -right-16 -bottom-24 h-64 w-64 rounded-full border border-white/12" />
          <div className="pointer-events-none absolute top-8 right-[30%] h-16 w-16 rounded-full border border-white/15" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[9px] font-extrabold tracking-[0.16em] text-white/90 uppercase backdrop-blur">
                <Sparkles className="h-3 w-3 text-[var(--ui-accent-light)]" /> Merchant Studio &middot; Store builder
              </span>
              <h1 className="mt-3 text-[30px] leading-[1.02] font-extrabold tracking-[-0.045em] text-white md:text-[38px]">
                Launch your own{" "}
                <span className="font-serif font-normal text-[var(--ui-accent-light)] italic">Yoka Store.</span>
              </h1>
              <p className="mt-2.5 max-w-xl text-[12.5px] leading-relaxed text-white/75 md:text-[13.5px]">
                Six prefilled steps. Brand it, pick products, customise your storefront and go live in minutes.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Demo steps prefilled", "Saves to this browser"].map((chip) => (
                  <span key={chip} className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-extrabold text-white/90 backdrop-blur">
                    <Check className="h-3 w-3 text-[var(--ui-accent-light)]" strokeWidth={3} />
                    {chip}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => saveDraft()}
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-[11.5px] font-extrabold text-ink transition-colors duration-200 hover:bg-paper"
              >
                Save draft
              </button>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-[11.5px] font-extrabold text-white backdrop-blur transition-colors duration-200 hover:bg-white/20"
              >
                Exit to dashboard
              </Link>
            </div>
          </div>
          {draftSavedAt ? <p className="relative mt-3 text-[10px] font-semibold text-white/65">Draft saved at {draftSavedAt} &middot; demo only</p> : null}
          {savedStore.launchedAt ? (
            <p className="relative mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-extrabold text-[var(--ui-accent-light)] backdrop-blur">
              <ShieldCheck className="h-3.5 w-3.5" />
              Existing store: {savedStore.name} &middot; launching again updates it
            </p>
          ) : null}
        </div>
      </section>

      {/* Progress steps */}
      <div className="rounded-[24px] border border-line bg-white p-3">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 lg:grid lg:grid-cols-6 lg:overflow-visible">
          {STEPS.map((item, index) => {
            const Icon = item.icon;
            const active = step === index;
            const done = index < step || (index < maxVisited && !active);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToStep(index)}
                disabled={index > maxVisited}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex min-w-[142px] flex-1 items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-colors duration-200 lg:min-w-0",
                  active
                    ? "gradient-brand border-transparent text-white"
                    : done
                      ? "border-brand/15 bg-lilac/50 text-brand-deep hover:bg-lilac"
                      : "border-line bg-white text-muted disabled:opacity-55",
                )}
              >
                <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[10px] font-extrabold", active ? "border-white/25 bg-white/15 text-white" : done ? "border-white bg-white text-brand-deep" : "border-line bg-paper text-muted")}>
                  {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <Icon className="h-3.5 w-3.5" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11.5px] font-extrabold">{item.label}</span>
                  <span className={cn("block truncate text-[9.5px] font-semibold", active ? "text-white/65" : "text-muted")}>{item.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper" aria-hidden="true">
          <span className="gradient-brand block h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ width: `${Math.round(((step + 1) / STEPS.length) * 100)}%` }} />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_318px] xl:items-start">
        <section className="min-w-0 rounded-[28px] border border-line bg-white p-5 md:p-6">
          {/* Step heading */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-3">
              {(() => {
                const Current = STEPS[step].icon;
                return (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
                    <Current className="h-[19px] w-[19px]" />
                  </span>
                );
              })()}
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-brand uppercase">
                  Step {step + 1} of {STEPS.length} · Demo prefilled
                </p>
                <h2 className="mt-0.5 text-[20px] leading-tight font-extrabold tracking-[-0.03em] text-ink md:text-[23px]">
                  {step === 0 && "Store identity"}
                  {step === 1 && "Brand, logo & colour"}
                  {step === 2 && "Choose your first products"}
                  {step === 3 && "Customise header, footer & mobile"}
                  {step === 4 && "Delivery, payments & payouts"}
                  {step === 5 && "Review & launch your store"}
                </h2>
              </div>
            </div>
            <span className="rounded-full bg-paper px-3 py-1.5 text-[10px] font-extrabold text-muted">{Math.round(((step + 1) / STEPS.length) * 100)}% complete</span>
          </div>

          <div className="pt-5">
            <div key={step} className="animate-step-in">
            {/* STEP 0 — IDENTITY */}
            {step === 0 ? (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Store name" value={draft.name} onChange={(v) => patch({ name: v, handle: v === DEMO_DRAFT.name ? draft.handle : draft.handle })} placeholder="e.g. YokaMart" />
                  <label className="block">
                    <span className="field-label">Store handle</span>
                    <span className="flex h-11 items-center rounded-xl border border-line bg-white px-3 focus-within:border-brand/50">
                      <span className="shrink-0 text-[10.5px] font-bold text-muted">yokamart.com/store/</span>
                      <input
                        value={draft.handle}
                        onChange={(event) => patch({ handle: slugify(event.target.value) })}
                        placeholder="your-store"
                        className="h-full min-w-0 flex-1 bg-transparent text-[12.5px] font-extrabold text-ink outline-none"
                      />
                    </span>
                    <span className="mt-1 block text-[10.5px] font-medium text-muted">Lowercase letters, numbers and dashes only.</span>
                  </label>
                  <Field label="Tagline" span value={draft.tagline} onChange={(v) => patch({ tagline: v })} placeholder="What makes your store special?" />
                  <label className="block sm:col-span-2">
                    <span className="field-label">Store story</span>
                    <textarea
                      rows={3}
                      value={draft.description}
                      onChange={(event) => patch({ description: event.target.value })}
                      placeholder="Tell shoppers about your store…"
                      className="field resize-none !rounded-xl text-[12.5px]"
                    />
                  </label>
                  <div>
                    <p className="field-label">Store category</p>
                    <AdminSelect ariaLabel="Store category" value={draft.category} onChange={(value) => patch({ category: value })} options={CATEGORY_OPTIONS.map((item) => ({ value: item, label: item }))} size="sm" />
                  </div>
                  <Field label="City / hub" value={draft.city} onChange={(v) => patch({ city: v })} placeholder="Lagos, Nigeria" />
                  <Field label="Support email" type="email" value={draft.supportEmail} onChange={(v) => patch({ supportEmail: v })} placeholder="hello@yourstore.com" />
                  <Field label="Support phone" value={draft.phone} onChange={(v) => patch({ phone: v })} placeholder="+234…" />
                </div>
                <div className="flex items-start gap-3 rounded-[20px] border border-brand/10 bg-lilac/40 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-deep">
                    <Globe className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[12px] font-extrabold text-ink">Your storefront address</p>
                    <p className="mt-0.5 break-all text-[11.5px] font-semibold text-brand-deep">yokamart.com/store/{handlePreview}</p>
                    <p className="mt-1 text-[10.5px] leading-relaxed font-medium text-muted">
                      This is a demo handle reserved for your store in this browser. You can change it any time before launch.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {/* STEP 1 — BRAND */}
            {step === 1 ? (
              <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
                <div>
                  <p className="field-label">Store logo</p>
                  <div className="rounded-[22px] border border-dashed border-brand/25 bg-paper/50 p-4">
                    <div className="flex items-center gap-4">
                      <span className="flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-[22px] border border-white bg-white px-3 shadow-sm">
                        {draft.logoUrl && !isThemeWordmark(draft.logoUrl) ? (
                          <Image src={draft.logoUrl} alt="Store logo preview" width={160} height={36} unoptimized className="h-7 w-auto max-w-[104px] object-contain" />
                        ) : (
                          <Logo href={null} color={accent.hex} className="h-6 max-w-[104px]" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-extrabold text-ink">Your logo, everywhere</p>
                        <p className="mt-0.5 text-[10.5px] leading-relaxed font-medium text-muted">
                          Used in the header, mobile header, footer and order emails. Upload a transparent PNG for the cleanest result.
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => logoInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[10.5px] font-extrabold text-white transition hover:bg-brand"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            Upload logo
                          </button>
                          {draft.logoUrl ? (
                            <button
                              type="button"
                              onClick={() => patch({ logoUrl: "" })}
                              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[10.5px] font-extrabold text-ink-soft transition hover:border-rose-200 hover:text-rose-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          ) : null}
                          <input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={(event) => onLogoFile(event.target.files?.[0] ?? null)} />
                        </div>
                      </div>
                    </div>
                    <label className="mt-3 block">
                      <span className="field-label">Or use a logo URL</span>
                      <input
                        value={draft.logoUrl.startsWith("data:") ? "" : draft.logoUrl}
                        onChange={(event) => patch({ logoUrl: event.target.value.trim() })}
                        placeholder={draft.logoUrl.startsWith("data:") ? "Uploaded logo is active" : "https://…/logo.png"}
                        className="field !h-10 !rounded-xl !py-2 text-[11.5px]"
                      />
                    </label>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-[18px] border border-line bg-white p-3">
                      <p className="text-[9px] font-extrabold tracking-[0.12em] text-muted uppercase">On light header</p>
                      <div className="mt-2 flex h-10 items-center justify-center">
                        {draft.logoUrl && !isThemeWordmark(draft.logoUrl) ? (
                          <Image src={draft.logoUrl} alt="" width={80} height={40} unoptimized style={{ height: `${Math.min(draft.logoHeight, 44)}px`, width: "auto" }} className="max-w-full object-contain" />
                        ) : (
                          <Logo href={null} color={accent.hex} className="h-4 max-w-full" />
                        )}
                      </div>
                    </div>
                    <div className="rounded-[18px] bg-[var(--ui-night)] p-3">
                      <p className="text-[9px] font-extrabold tracking-[0.12em] text-white/40 uppercase">On dark footer</p>
                      <div className="mt-2 flex h-10 items-center justify-center">
                        {draft.logoUrl && !isThemeWordmark(draft.logoUrl) ? (
                          <span className="inline-flex h-9 max-w-full items-center justify-center rounded-lg bg-white px-2">
                            <Image src={draft.logoUrl} alt="" width={80} height={32} unoptimized style={{ height: `${Math.min(draft.logoHeight, 32)}px`, width: "auto" }} className="max-w-full object-contain" />
                          </span>
                        ) : (
                          <Logo variant="light" href={null} className="h-4 max-w-full" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-5">
                  <div>
                    <p className="field-label">Brand accent colour</p>
                    <p className="mb-2 text-[10.5px] font-medium text-muted">Applies across your storefront on launch.</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {ACCENT_OPTIONS.map((option) => {
                        const active = draft.accent === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => patch({ accent: option.id })}
                            aria-pressed={active}
                            className={cn(
                              "flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-colors duration-200",
                              active ? "border-ink bg-white" : "border-line bg-paper/50 hover:border-brand/25 hover:bg-white",
                            )}
                          >
                            <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 bg-white" style={{ borderColor: active ? option.hex : "transparent" }}>
                              <span className="h-5 w-5 rounded-full" style={{ backgroundColor: option.hex }} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[11.5px] font-extrabold text-ink">{option.label}</span>
                              <span className="block text-[9.5px] font-semibold text-muted">{option.hex}</span>
                            </span>
                            {active ? <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={3} style={{ color: option.hex }} /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <p className="field-label">Logo size</p>
                    <div className="flex flex-wrap gap-2">
                      {[32, 40, 48, 54].map((height) => (
                        <button
                          key={height}
                          type="button"
                          onClick={() => patch({ logoHeight: height })}
                          aria-pressed={draft.logoHeight === height}
                          className={cn(
                            "rounded-xl border px-3.5 py-2 text-[11px] font-extrabold transition-colors duration-200",
                            draft.logoHeight === height ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-soft hover:border-brand/30",
                          )}
                        >
                          {height}px
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-[20px] border border-line bg-paper/50 p-4">
                    <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Brand preview</p>
                    <div className="mt-3 overflow-hidden rounded-[18px] border border-white bg-white shadow-sm">
                      <div className="flex items-center justify-between px-3.5 py-3" style={{ backgroundColor: accent.soft }}>
                        {draft.logoUrl && !isThemeWordmark(draft.logoUrl) ? (
                          <Image src={draft.logoUrl} alt="" width={90} height={40} unoptimized style={{ height: `${Math.min(draft.logoHeight, 40)}px`, width: "auto" }} className="max-w-[120px] object-contain" />
                        ) : (
                          <Logo href={null} color={accent.hex} className="h-5 max-w-[120px]" />
                        )}
                        <span className="rounded-full px-3 py-1.5 text-[9.5px] font-extrabold text-white" style={{ backgroundColor: accent.hex }}>Shop now</span>
                      </div>
                      <div className="px-3.5 py-3">
                        <p className="text-[13px] leading-tight font-extrabold tracking-[-0.02em] text-ink">{draft.name || "Your store"}</p>
                        <p className="mt-1 text-[10.5px] leading-relaxed font-medium text-muted">{draft.tagline || "Your tagline appears here."}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {/* STEP 2 — PRODUCTS */}
            {step === 2 ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative min-w-0 flex-1 sm:max-w-xs">
                    <SearchIcon />
                    <input
                      value={productQuery}
                      onChange={(event) => setProductQuery(event.target.value)}
                      placeholder="Search catalog…"
                      className="field !h-10 !rounded-xl !py-2 !pl-9 text-[11.5px]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-lilac px-3 py-1.5 text-[10.5px] font-extrabold text-brand-deep">{draft.products.length} selected</span>
                    <button type="button" onClick={() => patch({ products: PRODUCTS.map((product) => product.id) })} className="rounded-full border border-line bg-white px-3 py-1.5 text-[10.5px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand">Select all</button>
                    <button type="button" onClick={() => patch({ products: [] })} className="rounded-full border border-line bg-white px-3 py-1.5 text-[10.5px] font-extrabold text-ink-soft transition hover:border-rose-200 hover:text-rose-500">Clear</button>
                  </div>
                </div>
                <div data-lenis-prevent className="grid max-h-[430px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredProducts.map((product) => {
                    const active = draft.products.includes(product.id);
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => toggleProduct(product.id)}
                        aria-pressed={active}
                        className={cn(
                          "flex items-center gap-3 rounded-[18px] border p-2.5 text-left transition-colors duration-200",
                          active ? "border-brand/40 bg-lilac/35" : "border-line bg-white hover:border-brand/25 hover:bg-paper/40",
                        )}
                      >
                        <span className="relative h-13 w-13 shrink-0 overflow-hidden rounded-2xl bg-mist">
                          <Image src={product.image} alt={product.name} fill sizes="52px" className="object-cover" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11.5px] font-extrabold text-ink">{product.name}</span>
                          <span className="mt-0.5 block truncate text-[9.5px] font-semibold text-muted">{product.brand} · {product.category}</span>
                          <span className="mt-1 block text-[11px] font-extrabold text-brand-deep">${product.price}</span>
                        </span>
                        <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", active ? "border-brand bg-brand text-white" : "border-line bg-white text-transparent")}>
                          <Check className="h-3 w-3" strokeWidth={3.4} />
                        </span>
                      </button>
                    );
                  })}
                  {filteredProducts.length === 0 ? (
                    <p className="col-span-full rounded-2xl bg-paper px-4 py-8 text-center text-[11.5px] font-semibold text-muted">No products match “{productQuery}”.</p>
                  ) : null}
                </div>
                <p className="flex items-start gap-2 rounded-[18px] bg-paper px-3.5 py-3 text-[10.5px] leading-relaxed font-medium text-muted">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                  Tip: start with a focused first drop of 4–8 products. You can add or remove products any time from Products in Merchant Studio.
                </p>
              </div>
            ) : null}

            {/* STEP 3 — STOREFRONT */}
            {step === 3 ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-[20px] border border-brand/10 bg-lilac/35 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-deep">
                    <LayoutGrid className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[12px] font-extrabold text-ink">Make the storefront yours</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed font-medium text-muted">
                      Toggle header and mobile controls, footer sections and home-page sections. These changes save as you
                      click and are live on your storefront immediately.
                    </p>
                  </div>
                </div>
                <StorefrontCustomizer embedded autoSave />
              </div>
            ) : null}

            {/* STEP 4 — DELIVERY & PAYMENTS */}
            {step === 4 ? (
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-[22px] border border-line bg-paper/40 p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky text-blue-700"><Truck className="h-4 w-4" /></span>
                    <div>
                      <p className="text-[12.5px] font-extrabold text-ink">Delivery &amp; pickup</p>
                      <p className="text-[10px] font-medium text-muted">Demo values — editable later in Settings → Delivery.</p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-3">
                    <div>
                      <p className="field-label">Delivery network</p>
                      <AdminSelect
                        ariaLabel="Delivery network"
                        value={draft.deliveryMode}
                        onChange={(value) => patch({ deliveryMode: value as VendorStore["deliveryMode"] })}
                        options={[
                          { value: "network", label: "YokaMart delivery zones (recommended)" },
                          { value: "own", label: "My own dispatch / local delivery" },
                        ]}
                        size="sm"
                      />
                    </div>
                    <div>
                      <p className="field-label">Handling time</p>
                      <AdminSelect ariaLabel="Handling time" value={draft.handlingTime} onChange={(value) => patch({ handlingTime: value })} options={HANDLING_OPTIONS.map((item) => ({ value: item, label: item }))} size="sm" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label>
                        <span className="field-label">Standard fee (USD base)</span>
                        <span className="flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3">
                          <span className="text-[11px] font-extrabold text-muted">$</span>
                          <input type="number" min="0" step="0.5" value={draft.standardFee} onChange={(event) => patch({ standardFee: Math.max(0, Number(event.target.value) || 0) })} className="h-full w-full bg-transparent text-[12px] font-extrabold text-ink outline-none" />
                        </span>
                      </label>
                      <label>
                        <span className="field-label">Express fee (USD base)</span>
                        <span className="flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3">
                          <span className="text-[11px] font-extrabold text-muted">$</span>
                          <input type="number" min="0" step="0.5" value={draft.expressFee} onChange={(event) => patch({ expressFee: Math.max(0, Number(event.target.value) || 0) })} className="h-full w-full bg-transparent text-[12px] font-extrabold text-ink outline-none" />
                        </span>
                      </label>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white px-3.5 py-3">
                      <div>
                        <p className="text-[11.5px] font-extrabold text-ink">Pickup point</p>
                        <p className="mt-0.5 text-[10px] font-medium text-muted">Free collection from your Lagos hub</p>
                      </div>
                      <Toggle checked={draft.pickupEnabled} onChange={(v) => patch({ pickupEnabled: v })} label="Pickup point" />
                    </div>
                    <p className="rounded-xl bg-white px-3 py-2.5 text-[10px] leading-relaxed font-medium text-muted">
                      Converted automatically into the storefront currency. {draft.deliveryMode === "network" ? "All 36 states + FCT are covered by YokaMart delivery zones." : "You will arrange local dispatch for orders."}
                    </p>
                  </div>
                </div>

                <div className="rounded-[22px] border border-line bg-paper/40 p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lilac text-brand-deep"><CreditCard className="h-4 w-4" /></span>
                    <div>
                      <p className="text-[12.5px] font-extrabold text-ink">Payments &amp; payouts</p>
                      <p className="text-[10px] font-medium text-muted">Choose how shoppers pay you.</p>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-1.5">
                    {PAYMENT_OPTIONS.map((option) => {
                      const active = draft.payments.includes(option.id);
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => togglePayment(option.id)}
                          aria-pressed={active}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors duration-200",
                            active ? "border-brand/35 bg-white" : "border-transparent bg-white/50 hover:border-line hover:bg-white",
                          )}
                        >
                          <span>
                            <span className="block text-[11.5px] font-extrabold text-ink">{option.label}</span>
                            <span className="block text-[9.5px] font-medium text-muted">{option.copy}</span>
                          </span>
                          <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", active ? "border-brand bg-brand text-white" : "border-line bg-white text-transparent")}>
                            <Check className="h-3 w-3" strokeWidth={3.4} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 grid gap-2.5">
                    <Field label="Bank name" value={draft.bank.bankName} onChange={(v) => patchBank({ bankName: v })} />
                    <Field label="Account name" value={draft.bank.accountName} onChange={(v) => patchBank({ accountName: v })} />
                    <Field label="Account number" value={draft.bank.accountNumber} onChange={(v) => patchBank({ accountNumber: v.replace(/[^\d]/g, "").slice(0, 12) })} />
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold text-muted">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Demo payouts only — no real bank details are stored.
                  </p>
                </div>
              </div>
            ) : null}

            {/* STEP 5 — LAUNCH */}
            {step === 5 ? (
              <div className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[22px] border border-line bg-paper/40 p-4">
                    <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Store</p>
                    <div className="mt-2.5 flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white bg-white">
                        {draft.logoUrl && !isThemeWordmark(draft.logoUrl) ? <Image src={draft.logoUrl} alt="" width={36} height={36} unoptimized className="h-8 w-8 object-contain" /> : <Store className="h-5 w-5 text-brand" />}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-extrabold text-ink">{draft.name}</p>
                        <p className="truncate text-[10px] font-semibold text-brand-deep">yokamart.com/store/{handlePreview}</p>
                      </div>
                    </div>
                    <p className="mt-2.5 text-[10.5px] leading-relaxed font-medium text-muted">{draft.category} · {draft.city || "Nigeria"}</p>
                    <p className="mt-1 text-[10.5px] font-semibold text-ink-soft">{draft.supportEmail} · {draft.phone}</p>
                  </div>
                  <div className="rounded-[22px] border border-line bg-paper/40 p-4">
                    <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Brand</p>
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <span className="h-8 w-8 rounded-full border-2 border-white" style={{ backgroundColor: accent.hex }} />
                      <div>
                        <p className="text-[12px] font-extrabold text-ink">{accent.label}</p>
                        <p className="text-[10px] font-semibold text-muted">Logo height {draft.logoHeight}px</p>
                      </div>
                    </div>
                    <p className="mt-2.5 line-clamp-2 text-[10.5px] leading-relaxed font-medium text-muted">{draft.tagline}</p>
                    <span className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[9.5px] font-extrabold text-ink-soft">
                      <Check className="h-3 w-3 text-emerald-600" strokeWidth={3} /> Applied on launch
                    </span>
                  </div>
                  <div className="rounded-[22px] border border-line bg-paper/40 p-4">
                    <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">First drop · {selectedProducts.length} products</p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {selectedProducts.slice(0, 6).map((product) => (
                        <span key={product.id} className="relative h-10 w-10 overflow-hidden rounded-xl border border-white bg-mist">
                          <Image src={product.image} alt={product.name} fill sizes="40px" className="object-cover" />
                        </span>
                      ))}
                      {selectedProducts.length > 6 ? <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[10px] font-extrabold text-ink-soft">+{selectedProducts.length - 6}</span> : null}
                    </div>
                    <p className="mt-2 text-[10.5px] font-medium text-muted">Live on your storefront the moment you launch.</p>
                  </div>
                  <div className="rounded-[22px] border border-line bg-paper/40 p-4">
                    <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">Delivery &amp; payments</p>
                    <p className="mt-2 text-[11.5px] font-extrabold text-ink">
                      {draft.deliveryMode === "network" ? "YokaMart delivery zones" : "Own dispatch"} · ${draft.standardFee.toFixed(2)} standard / ${draft.expressFee.toFixed(2)} express
                    </p>
                    <p className="mt-1 text-[10.5px] font-medium text-muted">{draft.handlingTime} · {draft.pickupEnabled ? "Pickup enabled" : "Pickup off"}</p>
                    <p className="mt-2 text-[10.5px] font-semibold text-ink-soft">
                      {draft.payments.length} payment methods · payout to {draft.bank.bankName} ••••{draft.bank.accountNumber.slice(-4) || "----"}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="field-label">Choose your plan</p>
                    <div className="inline-flex rounded-full border border-line bg-paper/60 p-0.5" role="group" aria-label="Billing cycle">
                      {(["monthly", "yearly"] as const).map((cycle) => {
                        const active = draft.billingCycle === cycle;
                        return (
                          <button
                            key={cycle}
                            type="button"
                            onClick={() => patch({ billingCycle: cycle })}
                            aria-pressed={active}
                            className={cn(
                              "rounded-full px-3 py-1 text-[10px] font-extrabold transition-colors duration-200",
                              active ? "bg-ink text-white" : "text-muted hover:text-ink",
                            )}
                          >
                            {cycle === "monthly" ? "Monthly" : "Yearly · 20% off"}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                    {([
                      { id: "starter" as const, copy: "4% per sale on native orders", perks: ["Yoka Store storefront", "Standard analytics", "Email support"], badge: "Start simple" },
                      { id: "pro" as const, copy: "0% fees on native orders", perks: ["Everything in Starter", "Advanced analytics & profit", "Priority placement"], badge: "Most popular" },
                    ]).map((plan) => {
                      const active = draft.plan === plan.id;
                      const pricing = planPrice(plan.id, draft.billingCycle);
                      const PlanIcon = plan.id === "pro" ? Crown : Store;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={() => patch({ plan: plan.id })}
                          aria-pressed={active}
                          className={cn(
                            "group relative rounded-[24px] border p-4 text-left transition-all duration-200",
                            active
                              ? "border-brand bg-lilac/40 ring-1 ring-brand/15"
                              : "border-line bg-white hover:border-brand/30 hover:bg-paper/30",
                          )}
                        >
                          <span className="flex items-start justify-between gap-3">
                            <span className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={cn(
                                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition-colors duration-200",
                                  active
                                    ? "gradient-brand border-transparent text-white"
                                    : plan.id === "pro"
                                      ? "border-brand/15 bg-lilac text-brand-deep"
                                      : "border-line bg-paper text-ink-soft",
                                )}
                              >
                                <PlanIcon className="h-[18px] w-[18px]" />
                              </span>
                              <span className="min-w-0">
                                <span className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[13.5px] font-extrabold text-ink">{PLAN_PRICING[plan.id].name}</span>
                                  <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[8.5px] font-extrabold tracking-[0.02em]", plan.id === "pro" ? "bg-butter/80 text-[#5e4300]" : "bg-paper text-ink-soft")}>
                                    {plan.id === "pro" ? <Sparkles className="h-2.5 w-2.5" /> : null}
                                    {plan.badge}
                                  </span>
                                </span>
                                <span className="mt-0.5 block text-[10px] font-semibold text-muted">{plan.copy}</span>
                              </span>
                            </span>
                            <span
                              className={cn(
                                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-200",
                                active ? "border-emerald-500 bg-emerald-500 text-white" : "border-line bg-white text-transparent group-hover:border-brand/30",
                              )}
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={3.6} />
                            </span>
                          </span>
                          <span className="mt-3.5 flex items-end justify-between gap-2 border-t border-line/70 pt-3">
                            <span className="flex items-baseline gap-1.5">
                              <span className="text-[24px] leading-none font-extrabold tracking-[-0.035em] text-ink">{pricing.amountLabel}</span>
                              <span className="text-[10.5px] font-bold text-muted">{pricing.unit}</span>
                            </span>
                            {draft.billingCycle === "yearly" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-[9px] font-extrabold text-emerald-700">
                                <Percent className="h-3 w-3" strokeWidth={3} /> 20% off
                              </span>
                            ) : (
                              <span className="rounded-full bg-paper px-2.5 py-1 text-[9px] font-extrabold text-muted">Monthly</span>
                            )}
                          </span>
                          <span className="mt-2 block text-[10px] font-semibold text-muted">
                            {draft.billingCycle === "yearly"
                              ? `$${pricing.perMonth.toFixed(2)}/mo billed yearly · save $${pricing.saved.toFixed(2)}`
                              : "Billed monthly · cancel anytime"}
                          </span>
                          <span className="mt-3 block space-y-2">
                            {plan.perks.map((perk) => (
                              <span key={perk} className="flex items-center gap-2 text-[10.5px] font-bold text-ink-soft">
                                <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-full", active ? "bg-emerald-500 text-white" : "bg-mint text-emerald-700")}>
                                  <Check className="h-2.5 w-2.5" strokeWidth={3.6} />
                                </span>
                                {perk}
                              </span>
                            ))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-[18px] border border-line bg-paper/50 p-3.5">
                  <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand" />
                  <span className="text-[11px] leading-relaxed font-medium text-ink-soft">
                    I agree to the YokaMart seller{" "}
                    <Link href="/terms" className="font-extrabold text-brand underline decoration-brand/30 underline-offset-2">Terms &amp; Conditions</Link>{" "}
                    and{" "}
                    <Link href="/privacy" className="font-extrabold text-brand underline decoration-brand/30 underline-offset-2">Privacy &amp; Legal page</Link>. This is a demo launch — products, payouts and orders stay in this browser.
                  </span>
                </label>
              </div>
            ) : null}
            </div>
          </div>

          {/* Step nav */}
          <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 0}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-line bg-white px-5 py-3 text-xs font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand disabled:opacity-35"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <div className="flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center">
              <button type="button" onClick={() => saveDraft()} className="rounded-2xl px-4 py-3 text-[11px] font-extrabold text-muted transition hover:text-brand">
                Save draft
              </button>
              {step < STEPS.length - 1 ? (
                <button type="button" onClick={goNext} className="btn-solid inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-xs font-extrabold text-white">
                  Continue: {STEPS[step + 1].label}
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button type="button" onClick={handleLaunch} className="btn-solid inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-xs font-extrabold text-white">
                  <Rocket className="h-4 w-4" />
                  Create my store
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Sidebar */}
        <aside className="space-y-4 xl:sticky xl:top-[94px]">
          <section className="overflow-hidden rounded-[26px] border border-line bg-white">
            <div className="relative overflow-hidden px-4 pt-4 pb-5" style={{ background: `linear-gradient(135deg, ${accent.soft} 0%, #ffffff 70%)` }}>
              <div className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full border" style={{ borderColor: `${accent.hex}22` }} />
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-white/80 px-2.5 py-1 text-[9px] font-extrabold tracking-[0.1em] text-muted uppercase">Store preview</span>
                <span className="rounded-full bg-white/80 px-2.5 py-1 text-[9px] font-extrabold text-emerald-700">{hydrated ? "Draft" : "Loading"}</span>
              </div>
              <div className="relative mt-4 flex items-center gap-3">
                <span className="flex h-14 min-w-[64px] max-w-[132px] shrink-0 items-center justify-center overflow-hidden rounded-[18px] border-2 border-white bg-white px-3 shadow-sm">
                  {draft.logoUrl && !isThemeWordmark(draft.logoUrl) ? (
                    <Image src={draft.logoUrl} alt="" width={140} height={34} unoptimized className="h-7 w-auto max-w-[108px] object-contain" />
                  ) : (
                    <Logo href={null} color={accent.hex} className="h-6 max-w-[108px]" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] leading-tight font-extrabold tracking-[-0.02em] text-ink">{draft.name || "Your store name"}</p>
                  <p className="mt-0.5 truncate text-[10px] font-semibold" style={{ color: accent.hex }}>yokamart.com/store/{handlePreview}</p>
                </div>
              </div>
              <p className="relative mt-3 line-clamp-2 text-[11px] leading-relaxed font-medium text-ink-soft/75">{draft.tagline || "Your store tagline will appear here."}</p>
              <div className="relative mt-3 flex flex-wrap gap-1.5">
                <span className="rounded-full px-2.5 py-1 text-[9px] font-extrabold text-white" style={{ backgroundColor: accent.hex }}>{draft.category}</span>
                <span className="rounded-full bg-white px-2.5 py-1 text-[9px] font-extrabold text-ink-soft">{selectedProducts.length} products</span>
                <span className="rounded-full bg-white px-2.5 py-1 text-[9px] font-extrabold text-ink-soft">{`${PLAN_PRICING[draft.plan].name} · ${planPrice(draft.plan, draft.billingCycle).amountLabel}${draft.billingCycle === "yearly" ? "/yr" : "/mo"}`}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2 p-4">
              {[
                { label: "Store identity", done: Boolean(draft.name.trim() && draft.handle.trim()) },
                { label: "Brand & logo", done: Boolean(draft.logoUrl) || draft.accent !== DEMO_DRAFT.accent },
                { label: "Products", done: draft.products.length > 0 },
                { label: "Storefront layout", done: true },
                { label: "Payments", done: draft.payments.length > 0 },
                { label: "Payout details", done: Boolean(draft.bank.accountNumber) },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                  <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-full", item.done ? "bg-emerald-500 text-white" : "border border-line bg-white text-transparent")}>
                    <Check className="h-2.5 w-2.5" strokeWidth={3.6} />
                  </span>
                  <span className="truncate text-[10.5px] font-extrabold text-ink">{item.label}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[24px] bg-[var(--ui-night)] p-4 text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[9px] font-extrabold tracking-[0.08em] text-[var(--ui-accent-light)] uppercase">
              <Users className="h-3 w-3" />
              Included with every store
            </span>
            <div className="mt-3 space-y-1.5 text-[10.5px] font-medium text-white/65">
              {["Native Yoka Store storefront", "Secure YokaPay checkout", "Orders, customers & analytics", "Storefront customiser & logo"].map((item) => (
                <p key={item} className="flex items-center gap-1.5">
                  <Check className="h-3 w-3 shrink-0 text-[var(--ui-accent-light)]" strokeWidth={3} /> {item}
                </p>
              ))}
            </div>
          </section>

        </aside>
      </div>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 20 20" className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.7" />
      <path d="m13.2 13.2 3 3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
