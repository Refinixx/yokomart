"use client";

/* eslint-disable react-hooks/set-state-in-effect -- active pill geometry is measured after layout */

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  ArrowUpDown,
  Check,
  ChevronDown,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import FilterPanel from "@/components/store/FilterPanel";
import ProductCard from "@/components/store/ProductCard";
import { CategoryIcon } from "@/components/store/CategoryIcon";
import { useStore } from "@/components/providers/StoreProvider";
import {
  CATEGORY_TABS,
  DEFAULT_CATALOG_FILTERS,
  PRICE_MAX,
  PRICE_MIN,
  matchesCategory,
} from "@/lib/products";
import { useCatalog } from "@/lib/store-catalog";
import type { CatalogFilters, SortKey } from "@/lib/types";
import { cn } from "@/lib/format";

interface CatalogProps {
  initialCategory?: string;
  heading?: string;
  eyebrow?: string;
  description?: string;
  showPromo?: boolean;
}

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

const SORT_DESCRIPTIONS: Record<SortKey, string> = {
  featured: "Our curated order — bestsellers and fresh picks first.",
  newest: "Fresh drops and recently added pieces first.",
  "price-asc": "Budget-friendly finds first, low to high.",
  "price-desc": "Premium picks first, high to low.",
  rating: "Loved by shoppers — highest rated first.",
};

function PromoCard({ style }: { style?: CSSProperties }) {
  const { pushToast } = useStore();
  const [joined, setJoined] = useState(false);

  const join = () => {
    setJoined(true);
    pushToast("Welcome to Yoka Club", "Early access, free returns and member prices are now yours.", "success");
  };

  return (
    <div style={style} className="promo-gradient relative col-span-2 flex min-h-[268px] flex-col justify-between overflow-hidden rounded-[24px] p-5 text-white shadow-[0_26px_50px_-26px_rgba(55,40,190,0.8)] md:col-span-1 md:min-h-[340px] md:rounded-[28px] lg:min-h-[380px] lg:p-6">
      <div className="absolute -top-16 -right-14 h-48 w-48 rounded-full border border-white/20" />
      <div className="absolute top-4 right-4 h-64 w-64 rounded-full border border-white/10" />
      <div className="absolute -bottom-20 -left-12 h-56 w-56 rounded-full bg-white/10 blur-2xl" />

      <div className="relative flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-extrabold tracking-[0.18em] uppercase backdrop-blur">
          <Sparkles className="h-3.5 w-3.5 text-butter" />
          Yoka Club
        </span>
        <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold text-white/90 backdrop-blur">
          Free to join
        </span>
      </div>

      <div className="relative mt-6 max-w-[250px]">
        <h3 className="text-[27px] leading-[1.02] font-extrabold tracking-[-0.035em] lg:text-[33px]">
          Members get <span className="font-serif font-normal italic">first dibs.</span>
        </h3>
        <p className="mt-2.5 text-xs leading-relaxed text-white/80 lg:text-[13px]">
          Early access to drops, free returns and member-only prices — all year round.
        </p>
      </div>

      <div className="relative mt-6">
        <div className="mb-3.5 flex items-center gap-2.5">
          <div className="flex -space-x-2">
            {["/avatars/2.jpg", "/avatars/5.jpg", "/avatars/8.jpg"].map((avatar) => (
              <span key={avatar} className="relative h-7 w-7 overflow-hidden rounded-full border-2 border-white/80">
                <Image src={avatar} alt="" fill sizes="28px" className="object-cover" />
              </span>
            ))}
          </div>
          <span className="glass inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold text-ink">
            <Star className="h-3 w-3 fill-[#f5b82e] text-[#f5b82e]" />
            4.9/5
            <span className="font-medium text-ink-soft">· 12k members</span>
          </span>
        </div>
        <button
          type="button"
          onClick={join}
          disabled={joined}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold transition active:scale-[0.98]",
            joined ? "bg-mint text-emerald-800" : "bg-butter text-ink hover:brightness-105",
          )}
        >
          {joined ? (
            <>
              <Check className="h-4 w-4" /> You&apos;re in — welcome to the club
            </>
          ) : (
            <>
              Join Yoka Club <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default function Catalog({
  initialCategory = "all",
  heading = "Featured picks",
  eyebrow = "Curated for you",
  description = "The pieces our community keeps coming back to — tested, loved and ready to ship.",
  showPromo = true,
}: CatalogProps) {
  const { settings } = useStore();
  const { products, brands: catalogBrands } = useCatalog();
  const loadStep = Math.max(2, Math.min(48, Number.parseInt(settings.astra.perPage, 10) || 8));
  const gridColumnsClass =
    settings.astra.columns === "2"
      ? "grid-cols-2 md:grid-cols-2"
      : settings.astra.columns === "4"
        ? "grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
        : "grid-cols-2 md:grid-cols-3";
  const [filters, setFilters] = useState<CatalogFilters>(() => DEFAULT_CATALOG_FILTERS(initialCategory));
  const [visibleCount, setVisibleCount] = useState(loadStep);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisibleCount(loadStep);
  }, [loadStep]);
  useEffect(() => {
    if (!sortOpen) return;
    const onDown = (event: MouseEvent) => {
      if (!sortRef.current?.contains(event.target as Node)) setSortOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSortOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [sortOpen]);

  useEffect(() => {
    if (!sheetOpen && !sortSheetOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [sheetOpen, sortSheetOpen]);

  const updateFilters = (patch: Partial<CatalogFilters>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setVisibleCount(loadStep);
  };

  const resetFilters = () => {
    setFilters(DEFAULT_CATALOG_FILTERS("all"));
    setVisibleCount(loadStep);
  };

  const brandCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const brand of catalogBrands) counts[brand] = products.filter((product) => product.brand === brand).length;
    return counts;
  }, []);

  const histogram = useMemo(() => {
    const bins = Array.from({ length: 24 }, () => 0);
    for (const product of products) {
      const ratio = (product.price - PRICE_MIN) / (PRICE_MAX - PRICE_MIN);
      const index = Math.min(bins.length - 1, Math.max(0, Math.floor(ratio * bins.length)));
      bins[index] += 1;
    }
    return bins;
  }, []);

  const averagePrice = useMemo(
    () => Math.round(products.reduce((sum, product) => sum + product.price, 0) / products.length),
    [],
  );

  const filtered = useMemo(() => {
    const result = products.filter((product) => {
      if (!matchesCategory(product, filters.category)) return false;
      if (filters.brands.length > 0 && !filters.brands.includes(product.brand)) return false;
      if (product.price < filters.price[0] || product.price > filters.price[1]) return false;
      if (product.rating < filters.minRating) return false;
      if (filters.delivery === "express" && !product.express) return false;
      if (filters.inStockOnly && product.stock <= 0) return false;
      return true;
    });

    switch (filters.sort) {
      case "price-asc":
        return [...result].sort((a, b) => a.price - b.price);
      case "price-desc":
        return [...result].sort((a, b) => b.price - a.price);
      case "rating":
        return [...result].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      case "newest":
        return [...result].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      default:
        return result;
    }
  }, [filters]);

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const tab of CATEGORY_TABS) counts[tab.id] = products.filter((product) => matchesCategory(product, tab.id)).length;
    return counts;
  }, []);

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (filters.category !== "all") {
    activeChips.push({
      key: "category",
      label: CATEGORY_TABS.find((tab) => tab.id === filters.category)?.label ?? filters.category,
      onRemove: () => updateFilters({ category: "all" }),
    });
  }
  for (const brand of filters.brands) {
    activeChips.push({
      key: `brand-${brand}`,
      label: brand,
      onRemove: () => updateFilters({ brands: filters.brands.filter((item) => item !== brand) }),
    });
  }
  if (filters.price[0] !== PRICE_MIN || filters.price[1] !== PRICE_MAX) {
    activeChips.push({
      key: "price",
      label: `$${filters.price[0]} – $${filters.price[1]}`,
      onRemove: () => updateFilters({ price: [PRICE_MIN, PRICE_MAX] }),
    });
  }
  if (filters.minRating > 0) {
    activeChips.push({
      key: "rating",
      label: `${filters.minRating}+ stars`,
      onRemove: () => updateFilters({ minRating: 0 }),
    });
  }
  if (filters.delivery === "express") {
    activeChips.push({
      key: "delivery",
      label: "Express delivery",
      onRemove: () => updateFilters({ delivery: "standard" }),
    });
  }
  if (filters.inStockOnly) {
    activeChips.push({
      key: "stock",
      label: "In stock",
      onRemove: () => updateFilters({ inStockOnly: false }),
    });
  }

  const activeFilterCount =
    (filters.category !== "all" ? 1 : 0) +
    filters.brands.length +
    (filters.price[0] !== PRICE_MIN || filters.price[1] !== PRICE_MAX ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.delivery === "express" ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0);

  const promoEligible =
    showPromo &&
    filters.category === "all" &&
    filters.brands.length === 0 &&
    filters.price[0] === PRICE_MIN &&
    filters.price[1] === PRICE_MAX &&
    filters.minRating === 0 &&
    filters.delivery === "standard" &&
    !filters.inStockOnly &&
    filters.sort === "featured";

  // Keep every product card mounted (hidden via CSS) so switching category pills never
  // remounts cards or reloads images — the grid swaps instantly with no flashing.
  const visibleIds = new Set(visible.map((product) => product.id));
  const filteredIndex = new Map(filtered.map((product, index) => [product.id, index]));
  const orderedProducts = useMemo(() => {
    const filteredIds = new Set(filtered.map((product) => product.id));
    return [...filtered, ...products.filter((product) => !filteredIds.has(product.id))];
  }, [filtered]);
  const promoSlot = promoEligible && visible.length > 4 ? 4 : -1;

  const filtersPanel = (
    <FilterPanel
      brands={catalogBrands}
      filters={filters}
      onChange={updateFilters}
      onReset={resetFilters}
      brandCounts={brandCounts}
      histogram={histogram}
      averagePrice={averagePrice}
    />
  );

  return (
    <section id="catalog" className="scroll-mt-24 px-4 pt-7 pb-10 md:px-6 md:pt-10 xl:px-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <span className="eyebrow-pill">{eyebrow}</span>
          <h2 className="text-balance mt-3.5 text-[32px] leading-[1.02] font-extrabold tracking-[-0.045em] text-ink md:text-[42px]">
            {heading.trim().split(/\s+/).length > 1 ? (
              <>
                {heading.trim().split(/\s+/).slice(0, -1).join(" ")}{" "}
                <span className="font-serif font-normal text-brand italic">
                  {heading.trim().split(/\s+/).slice(-1)[0]}.
                </span>
              </>
            ) : (
              <>
                {heading}{" "}
                <span className="font-serif font-normal text-brand italic">edit.</span>
              </>
            )}
          </h2>
          <p className="mt-2.5 max-w-lg text-[13px] leading-relaxed text-muted md:text-sm">{description}</p>
        </div>

        <div className="relative hidden lg:block" ref={sortRef}>
          <button
            type="button"
            onClick={() => setSortOpen((open) => !open)}
            aria-expanded={sortOpen}
            aria-haspopup="listbox"
            className={cn(
              "flex items-center gap-2.5 rounded-full border bg-white py-2 pr-2 pl-4 text-xs font-bold text-ink shadow-sm transition-all duration-300",
              sortOpen ? "border-brand/40 shadow-[0_12px_28px_-18px_rgba(60,45,150,0.55)]" : "border-line hover:border-brand/30",
            )}
          >
            <span className="font-semibold text-muted">Sort by</span>
            <span className="h-4 w-px bg-line" />
            <span className="min-w-[108px] text-left">{SORT_OPTIONS.find((o) => o.value === filters.sort)?.label}</span>
            <span className={cn("flex h-7 w-7 items-center justify-center rounded-full transition-all duration-300", sortOpen ? "rotate-180 bg-brand text-white" : "bg-paper text-muted")}>
              <ChevronDown className="h-3.5 w-3.5" />
            </span>
          </button>
          <div
            role="listbox"
            aria-label="Sort products"
            className={cn(
              "absolute top-[calc(100%+10px)] right-0 z-50 w-[300px] origin-top-right rounded-[22px] border border-line bg-white p-2 shadow-[0_30px_64px_-28px_rgba(25,18,72,0.45)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              sortOpen ? "visible translate-y-0 scale-100 opacity-100" : "invisible -translate-y-2 scale-[0.97] opacity-0",
            )}
          >
            <p className="px-3 pt-2 pb-1.5 text-[9.5px] font-extrabold tracking-[0.16em] text-muted uppercase">Sort products</p>
            {SORT_OPTIONS.map((option) => {
              const active = filters.sort === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    updateFilters({ sort: option.value });
                    setSortOpen(false);
                  }}
                  className={cn("flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition", active ? "bg-lilac/70" : "hover:bg-paper")}
                >
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-xs font-extrabold", active ? "text-brand-deep" : "text-ink")}>{option.label}</span>
                    <span className="mt-0.5 block text-[10px] leading-relaxed font-medium text-muted">{SORT_DESCRIPTIONS[option.value]}</span>
                  </span>
                  <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition", active ? "border-brand bg-brand text-white" : "border-line bg-white text-transparent")}>
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop category pills - instant, clean state switch */}
      <div className="no-scrollbar mt-6 hidden items-center gap-2 overflow-x-auto pb-1 lg:flex">
        {CATEGORY_TABS.map((tab) => {
          const active = filters.category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => updateFilters({ category: tab.id })}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-[12.5px] font-bold transition-colors duration-150",
                active
                  ? "gradient-brand border-transparent text-white"
                  : "border-line bg-white text-ink-soft hover:border-brand/30 hover:text-brand",
              )}
              aria-pressed={active}
            >
              {tab.label}
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-extrabold",
                  active ? "bg-white/20 text-white" : "bg-mist text-muted",
                )}
              >
                {categoryCounts[tab.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Mobile / tablet circular categories */}
      <div className="no-scrollbar -mx-1 mt-5 flex gap-3.5 overflow-x-auto px-1 pt-1 pb-2 lg:hidden">
        {CATEGORY_TABS.map((tab) => {
          const active = filters.category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => updateFilters({ category: tab.id })}
              className="flex w-[64px] shrink-0 flex-col items-center gap-1.5"
              aria-pressed={active}
            >
              <span
                className={cn(
                  "flex h-[58px] w-[58px] items-center justify-center rounded-[20px] transition",
                  active
                    ? "gradient-brand text-white shadow-[0_14px_24px_-14px_rgba(70,65,240,0.95)]"
                    : "border border-line bg-white text-ink shadow-[0_10px_20px_-16px_rgba(30,20,90,0.5)]",
                )}
              >
                <CategoryIcon id={tab.id} className="h-[22px] w-[22px]" />
              </span>
              <span
                className={cn(
                  "w-full truncate text-center text-[10.5px] font-bold",
                  active ? "text-brand" : "text-muted",
                )}
              >
                {tab.short}
              </span>
            </button>
          );
        })}
      </div>

      {/* Mobile / tablet quick controls */}
      <div className="no-scrollbar -mx-4 mt-2 flex items-center gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2.5 text-xs font-bold text-ink shadow-sm"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters
          {activeFilterCount > 0 ? (
            <span className="gradient-brand flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white">
              {activeFilterCount}
            </span>
          ) : null}
        </button>
        {[
          {
            key: "top",
            label: "Top rated",
            active: filters.minRating === 4.8,
            onClick: () => updateFilters({ minRating: filters.minRating === 4.8 ? 0 : 4.8 }),
          },
          {
            key: "under150",
            label: "Under $150",
            active: filters.price[1] === 150,
            onClick: () =>
              updateFilters({
                price: filters.price[1] === 150 ? [PRICE_MIN, PRICE_MAX] : [PRICE_MIN, 150],
              }),
          },
          {
            key: "new",
            label: "New in",
            active: filters.category === "new",
            onClick: () => updateFilters({ category: filters.category === "new" ? "all" : "new" }),
          },
          {
            key: "deals",
            label: "Deals",
            active: filters.category === "deals",
            onClick: () => updateFilters({ category: filters.category === "deals" ? "all" : "deals" }),
          },
        ].map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={chip.onClick}
            aria-pressed={chip.active}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-2.5 text-xs font-bold transition",
              chip.active
                ? "gradient-brand text-white shadow-[0_10px_20px_-14px_rgba(70,65,240,0.95)]"
                : "border border-line bg-white text-ink-soft",
            )}
          >
            {chip.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setSortSheetOpen(true)}
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2.5 text-xs font-bold text-ink-soft"
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-muted" />
          Sort: {SORT_OPTIONS.find((o) => o.value === filters.sort)?.label}
          <ChevronDown className="h-3.5 w-3.5 text-muted" />
        </button>
      </div>

      <div className="mt-4 grid gap-5 lg:mt-6 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)] xl:gap-6">
        <aside className="hidden lg:block">
          <div className="sticky top-[100px]">{filtersPanel}</div>
        </aside>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-muted">
              Showing <span className="font-extrabold text-ink">{visible.length}</span> of{" "}
              <span className="font-extrabold text-ink">{filtered.length}</span> products
            </p>
            {activeChips.length > 0 ? (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-bold text-brand transition hover:text-brand-deep"
              >
                Clear all
              </button>
            ) : null}
          </div>

          {activeChips.length > 0 ? (
            <div className="mb-4 flex flex-wrap gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-lilac px-3 py-1.5 text-[11px] font-bold text-brand-deep transition hover:border-brand/40"
                >
                  {chip.label}
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          ) : null}

          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-brand/25 bg-white px-6 py-16 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lilac text-brand">
                <SlidersHorizontal className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-lg font-extrabold tracking-[-0.02em] text-ink">
                No matches — yet
              </h3>
              <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted">
                Try widening your price range or removing a filter or two.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="btn-solid mt-5 rounded-full px-5 py-2.5 text-sm font-bold text-white"
              >
                Clear all filters
              </button>
            </div>
          ) : null}

          <div className={cn("grid gap-3 sm:gap-4 lg:gap-x-5 lg:gap-y-8 xl:gap-x-6", gridColumnsClass, visible.length === 0 && "hidden")}>
            {orderedProducts.map((product) => {
              const isVisible = visibleIds.has(product.id);
              const orderIndex = filteredIndex.get(product.id) ?? 0;
              const cardOrder = promoSlot !== -1 && orderIndex >= promoSlot ? orderIndex + 1 : orderIndex;
              return (
                <div key={product.id} className={cn("min-w-0", !isVisible && "hidden")} style={{ order: cardOrder }}>
                  <ProductCard product={product} priority />
                </div>
              );
            })}
            {promoSlot !== -1 ? <PromoCard style={{ order: promoSlot }} /> : null}
          </div>

          {visible.length > 0 ? (
            <div className="mt-8 flex flex-col items-center gap-2">
              {hasMore ? (
                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + loadStep)}
                  className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-white px-6 py-3 text-sm font-bold text-ink shadow-sm transition hover:border-brand/50 hover:text-brand active:scale-[0.98]"
                >
                  Load more products
                  <span className="rounded-full bg-lilac px-2 py-0.5 text-[11px] font-extrabold text-brand-deep">
                    +{Math.min(loadStep, filtered.length - visible.length)}
                  </span>
                </button>
              ) : (
                <p className="text-xs font-semibold text-muted">
                  You&apos;ve seen all {filtered.length} {filtered.length === 1 ? "product" : "products"} in this edit.
                </p>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Mobile sort sheet */}
      {sortSheetOpen ? (
        <div className="fixed inset-0 z-[160] flex flex-col justify-end bg-ink/45 backdrop-blur-sm lg:hidden" role="dialog" aria-modal="true" aria-label="Sort products">
          <button type="button" className="absolute inset-0 cursor-default" onClick={() => setSortSheetOpen(false)} aria-label="Close sort options" />
          <div data-lenis-prevent className="animate-sheet-up relative rounded-t-[32px] bg-paper p-4 pb-6 shadow-2xl">
            <div className="mb-3 flex items-center justify-between px-1">
              <div>
                <h2 className="text-lg font-extrabold tracking-[-0.02em] text-ink">Sort products</h2>
                <p className="text-xs text-muted">Choose how this edit is ordered.</p>
              </div>
              <button type="button" onClick={() => setSortSheetOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink shadow-sm" aria-label="Close sort options">
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>
            <div className="space-y-1.5">
              {SORT_OPTIONS.map((option) => {
                const active = filters.sort === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      updateFilters({ sort: option.value });
                      setSortSheetOpen(false);
                    }}
                    className={cn("flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition", active ? "border-brand/35 bg-white shadow-sm" : "border-transparent bg-white/60 hover:bg-white")}
                  >
                    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", active ? "gradient-brand text-white" : "bg-lilac text-brand-deep")}>
                      <ArrowUpDown className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-extrabold text-ink">{option.label}</span>
                      <span className="mt-0.5 block text-[10.5px] leading-relaxed font-medium text-muted">{SORT_DESCRIPTIONS[option.value]}</span>
                    </span>
                    <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", active ? "border-brand bg-brand text-white" : "border-line bg-white text-transparent")}>
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile filter sheet */}
      {sheetOpen ? (
        <div
          className="fixed inset-0 z-[160] flex flex-col justify-end bg-ink/45 backdrop-blur-sm lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter products"
        >
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            onClick={() => setSheetOpen(false)}
            aria-label="Close filters"
          />
          <div data-lenis-prevent className="animate-sheet-up relative max-h-[90vh] overflow-y-auto rounded-t-[32px] bg-paper p-4 pb-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between px-1">
              <div>
                <h2 className="text-lg font-extrabold tracking-[-0.02em] text-ink">Fine-tune your finds</h2>
                <p className="text-xs text-muted">Filters apply as you go.</p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink shadow-sm"
                aria-label="Close filters"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            {filtersPanel}
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="btn-solid sticky bottom-0 mt-4 w-full rounded-2xl py-3.5 text-sm font-extrabold text-white shadow-[0_16px_30px_-14px_rgba(70,60,230,0.85)]"
            >
              Show {filtered.length} {filtered.length === 1 ? "product" : "products"}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
