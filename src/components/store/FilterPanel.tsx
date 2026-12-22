"use client";

import { useState } from "react";
import { Check, ChevronDown, RotateCcw, Star } from "lucide-react";
import { PRICE_MAX, PRICE_MIN } from "@/lib/products";
import BrandMark from "@/components/store/BrandMark";
import type { CatalogFilters } from "@/lib/types";
import { cn } from "@/lib/format";

interface FilterPanelProps {
  filters: CatalogFilters;
  onChange: (patch: Partial<CatalogFilters>) => void;
  onReset: () => void;
  brands: string[];
  brandCounts: Record<string, number>;
  histogram: number[];
  averagePrice: number;
}

const RATING_OPTIONS = [
  { value: 4.8, label: "Top rated" },
  { value: 4.5, label: "4.5 & up" },
  { value: 4, label: "4 & up" },
  { value: 0, label: "Any rating" },
];

function PriceRange({
  value,
  onChange,
  histogram,
}: {
  value: [number, number];
  onChange: (value: [number, number]) => void;
  histogram: number[];
}) {
  const pct = (price: number) => ((price - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100;
  const left = pct(value[0]);
  const right = pct(value[1]);
  const maxBin = Math.max(1, ...histogram);

  return (
    <div>
      <div className="flex h-12 items-end gap-[3px]" aria-hidden="true">
        {histogram.map((count, index) => {
          const binPrice = PRICE_MIN + ((index + 0.5) / histogram.length) * (PRICE_MAX - PRICE_MIN);
          const inRange = binPrice >= value[0] && binPrice <= value[1];
          const height = 18 + (count / maxBin) * 82;
          return (
            <span
              key={index}
              style={{ height: `${height}%` }}
              className={cn(
                "min-h-[10%] flex-1 rounded-t-[4px] transition-colors duration-300",
                inRange ? "bg-brand-soft" : "bg-lilac/80",
              )}
            />
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <span className="gradient-brand rounded-full px-3 py-1 text-[11px] font-extrabold text-white">
          ${value[0]}
        </span>
        <span className="gradient-brand rounded-full px-3 py-1 text-[11px] font-extrabold text-white">
          ${value[1]}
        </span>
      </div>

      <div className="range-wrap mt-2">
        <div className="range-track" />
        <div className="range-fill" style={{ left: `${left}%`, right: `${100 - right}%` }} />
        <input
          type="range"
          min={PRICE_MIN}
          max={PRICE_MAX}
          step={10}
          value={value[0]}
          onChange={(event) => {
            const next = Math.min(Number(event.target.value), value[1] - 20);
            onChange([Math.max(PRICE_MIN, next), value[1]]);
          }}
          className="range-input"
          aria-label="Minimum price"
        />
        <input
          type="range"
          min={PRICE_MIN}
          max={PRICE_MAX}
          step={10}
          value={value[1]}
          onChange={(event) => {
            const next = Math.max(Number(event.target.value), value[0] + 20);
            onChange([value[0], Math.min(PRICE_MAX, next)]);
          }}
          className="range-input"
          aria-label="Maximum price"
        />
      </div>
    </div>
  );
}

export default function FilterPanel({
  filters,
  onChange,
  onReset,
  brands,
  brandCounts,
  histogram,
  averagePrice,
}: FilterPanelProps) {
  const [showAllBrands, setShowAllBrands] = useState(false);
  const visibleBrands = showAllBrands ? brands : brands.slice(0, 5);

  const toggleBrand = (brand: string) => {
    onChange({
      brands: filters.brands.includes(brand)
        ? filters.brands.filter((item) => item !== brand)
        : [...filters.brands, brand],
    });
  };

  return (
    <div className="rounded-[28px] border border-line bg-white p-5">
      {/* Price */}
      <section>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-extrabold tracking-[-0.01em] text-ink">Price Range</h3>
            <p className="mt-1 text-[11px] font-medium text-muted">
              The average price is ${averagePrice}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange({ price: [PRICE_MIN, PRICE_MAX] })}
            className="text-[11px] font-bold text-muted transition hover:text-brand"
          >
            Reset
          </button>
        </div>
        <div className="mt-4">
          <PriceRange histogram={histogram} value={filters.price} onChange={(price) => onChange({ price })} />
        </div>
      </section>

      {/* Rating */}
      <section className="mt-5 border-t border-line pt-5">
        <h3 className="text-[15px] font-extrabold tracking-[-0.01em] text-ink">Star Rating</h3>
        <div className="mt-2.5 space-y-1">
          {RATING_OPTIONS.map((option) => {
            const active = filters.minRating === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange({ minRating: option.value })}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition",
                  active ? "bg-lilac" : "hover:bg-mist",
                )}
                aria-pressed={active}
              >
                <span className="flex items-center gap-2">
                  {option.value > 0 ? (
                    <span className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={cn(
                            "h-3.5 w-3.5",
                            star <= Math.round(option.value)
                              ? "fill-[#f5b82e] text-[#f5b82e]"
                              : "fill-[#e9e5f2] text-[#e9e5f2]",
                          )}
                        />
                      ))}
                    </span>
                  ) : (
                    <span className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} className="h-3.5 w-3.5 fill-[#e9e5f2] text-[#e9e5f2]" />
                      ))}
                    </span>
                  )}
                  <span className={cn("text-xs font-bold", active ? "text-brand-deep" : "text-ink-soft")}>
                    {option.label}
                  </span>
                </span>
                <span
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded-full border-2 transition",
                    active ? "border-brand bg-brand" : "border-[#dcd7e8] bg-white",
                  )}
                >
                  {active ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Brand */}
      <section className="mt-4 border-t border-line pt-5">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-extrabold tracking-[-0.01em] text-ink">Brand</h3>
          <button
            type="button"
            onClick={() => onChange({ brands: [] })}
            className="text-[11px] font-bold text-muted transition hover:text-brand"
          >
            Reset
          </button>
        </div>
        <div className="mt-3 space-y-1">
          {visibleBrands.map((brand) => {
            const active = filters.brands.includes(brand);
            return (
              <button
                key={brand}
                type="button"
                onClick={() => toggleBrand(brand)}
                className="group flex w-full items-center gap-2.5 rounded-xl px-1.5 py-1.5 text-left transition-colors duration-200 hover:bg-paper"
                aria-pressed={active}
              >
                <BrandMark brand={brand} />
                <span className="flex-1">
                  <span className="block text-xs font-bold text-ink">{brand}</span>
                  <span className="block text-[10px] font-medium text-muted">{brandCounts[brand] ?? 0} items</span>
                </span>
                <span
                  className={cn(
                    "flex h-[18px] w-[18px] items-center justify-center rounded-md border-2 transition",
                    active ? "border-brand bg-brand text-white" : "border-[#dcd7e8] bg-white",
                  )}
                >
                  {active ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                </span>
              </button>
            );
          })}
        </div>
        {brands.length > 5 ? (
          <button
            type="button"
            onClick={() => setShowAllBrands((current) => !current)}
            className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-brand transition hover:text-brand-deep"
          >
            {showAllBrands ? "Show fewer brands" : `More brands (${brands.length - 5})`}
            <ChevronDown className={cn("h-3.5 w-3.5 transition", showAllBrands && "rotate-180")} />
          </button>
        ) : null}
      </section>

      {/* Delivery */}
      <section className="mt-4 border-t border-line pt-5">
        <h3 className="text-[15px] font-extrabold tracking-[-0.01em] text-ink">Delivery Options</h3>
        <div className="mt-3 flex rounded-full bg-mist p-1">
          {(["standard", "express"] as const).map((option) => {
            const active = filters.delivery === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => onChange({ delivery: option })}
                className={cn(
                  "flex-1 rounded-full px-3 py-2 text-xs font-bold capitalize transition",
                  active
                    ? "gradient-brand text-white"
                    : "text-ink-soft hover:text-ink",
                )}
                aria-pressed={active}
              >
                {option === "standard" ? "Standard" : "Express"}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
          {filters.delivery === "express"
            ? "Express-eligible items only — 1–2 business day delivery."
            : "Zone-based standard delivery fee shown at checkout."}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-ink">In stock only</p>
            <p className="text-[10.5px] text-muted">Hide items that are sold out</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={filters.inStockOnly}
            aria-label="Show in-stock items only"
            onClick={() => onChange({ inStockOnly: !filters.inStockOnly })}
            className={cn(
              "relative h-6 w-10 shrink-0 rounded-full transition",
              filters.inStockOnly ? "bg-brand" : "bg-[#ded9ea]",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 h-5 w-5 rounded-full bg-white transition",
                filters.inStockOnly ? "left-[18px]" : "left-0.5",
              )}
            />
          </button>
        </div>
      </section>

      <button
        type="button"
        onClick={onReset}
        className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border border-line py-2.5 text-xs font-bold text-ink-soft transition hover:border-brand/30 hover:text-brand"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset all filters
      </button>
    </div>
  );
}
