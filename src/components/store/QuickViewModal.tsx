"use client";

/* eslint-disable react-hooks/set-state-in-effect -- portal mounts after hydration so server and client markup match */

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  Check,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { useCatalog } from "@/lib/store-catalog";
import { BadgePill } from "@/components/store/ProductCard";
import { cn, discountPercent, money } from "@/lib/format";
import { useCurrency } from "@/lib/use-currency";
import type { Product } from "@/lib/types";

const VIEW_STYLES = [
  "scale-100 object-center",
  "scale-[1.45] object-[28%_38%]",
  "scale-[1.25] object-[72%_62%]",
];

const PERKS = [
  { icon: Truck, label: "Zone delivery", copy: "36 states + FCT", tone: "bg-sky text-blue-700" },
  { icon: RotateCcw, label: "30-day returns", copy: "Free & easy", tone: "bg-mint text-emerald-700" },
  { icon: ShieldCheck, label: "2-yr warranty", copy: "Covered", tone: "bg-lilac text-brand-deep" },
];

export default function QuickViewModal() {
  useCurrency();
  const { quickViewProductId, closeQuickView } = useStore();
  const { productMap } = useCatalog();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !quickViewProductId) return null;
  const product = productMap[quickViewProductId];
  if (!product) return null;

  return createPortal(<QuickViewDialog key={product.id} product={product} onClose={closeQuickView} />, document.body);
}

function QuickViewDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const { addToCart, toggleFavorite, isFavorite, settings } = useStore();
  const [view, setView] = useState(0);
  const [color, setColor] = useState(product.colors[0]?.name ?? "");
  const availableColors = product.colors.filter((option, index) => index === 0 || Boolean(option.image));
  const selectedColor = availableColors.find((option) => option.name === color) ?? availableColors[0];
  const activeColor = selectedColor?.name ?? "";
  const displayImage = selectedColor?.image || product.image;
  const [size, setSize] = useState(product.sizes?.[0] ?? "");
  const activeSize = product.sizes?.includes(size) ? size : (product.sizes?.[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [qtyDraft, setQtyDraft] = useState("1");
  const dialogRef = useRef<HTMLDivElement>(null);

  const favorite = isFavorite(product.id);
  const discount = discountPercent(product.price, product.compareAtPrice);
  const maxQty = Math.max(1, product.stock);
  const inStock = product.stock > 0;
  const lineTotal = product.price * quantity;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const focusTimer = window.setTimeout(() => dialogRef.current?.focus(), 40);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
    };
  }, [onClose]);

  const chooseQuantity = (next: number) => {
    const clamped = Math.max(1, Math.min(maxQty, Number.isFinite(next) ? Math.round(next) : 1));
    setQuantity(clamped);
    setQtyDraft(String(clamped));
  };

  const updateQtyDraft = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 5);
    setQtyDraft(digits);
    if (digits) setQuantity(Math.max(1, Math.min(maxQty, Number(digits))));
  };

  const handleAdd = () => {
    if (!inStock) return;
    onClose();
    addToCart(product.id, quantity, {
      color: activeColor || undefined,
      size: product.sizes ? activeSize : undefined,
    });
  };

  const onDialogKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusables || focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[230] flex items-center justify-center p-3 sm:p-5 md:p-8"
      role="presentation"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close quick view"
        className="absolute inset-0 cursor-default bg-[#f4f2fa]/65 backdrop-blur-md"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`quick-view-title-${product.id}`}
        tabIndex={-1}
        onKeyDown={onDialogKeyDown}
        data-lenis-prevent
        className="animate-modal-pop relative z-10 flex h-[min(92dvh,760px)] w-full max-w-[980px] flex-col overflow-hidden rounded-[28px] border border-white bg-white shadow-[0_40px_90px_-36px_rgba(30,20,90,0.45)] outline-none md:grid md:h-[min(86vh,700px)] md:grid-cols-[1.02fr_0.98fr]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/90 text-ink backdrop-blur transition-colors duration-200 hover:bg-lilac hover:text-brand-deep md:top-4 md:right-4 md:h-10 md:w-10"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Visual panel */}
        <div className="gradient-brand-soft relative h-[228px] shrink-0 overflow-hidden p-3.5 sm:h-[280px] sm:p-5 md:h-full md:p-6">
          <div className="pointer-events-none absolute -top-16 -left-12 h-44 w-44 rounded-full bg-white/55 blur-2xl" />
          <div className="pointer-events-none absolute -right-10 -bottom-14 h-48 w-48 rounded-full border border-brand/10" />
          <div className="relative flex h-full min-h-0 flex-col">
            <div className="relative min-h-0 flex-1 overflow-hidden rounded-[22px] border-2 border-white/70 bg-white/70">
              <Image
                key={displayImage}
                src={displayImage}
                alt={`${product.name} ? ${selectedColor?.name ?? "default"}`}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 500px"
                className={cn(
                  "object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  VIEW_STYLES[view],
                )}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
              {product.badge ? <BadgePill badge={product.badge} className="absolute top-3 left-3 shadow-sm" /> : null}
              <span className="glass absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-extrabold text-ink">
                <Star className="h-3 w-3 fill-[#f5b82e] text-[#f5b82e]" />
                {product.rating.toFixed(1)}
                <span className="font-medium text-muted">({product.reviewCount})</span>
              </span>
              <span className="glass absolute right-3 bottom-3 hidden items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-extrabold text-ink sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {product.sold}+ sold
              </span>
            </div>

            <div className="mt-3 hidden items-center gap-2 md:flex">
              {VIEW_STYLES.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setView(index)}
                  aria-label={`View ${index + 1} of ${product.name}`}
                  aria-pressed={view === index}
                  className={cn(
                    "relative h-11 w-11 overflow-hidden rounded-xl border-2 bg-white/70 transition-colors duration-200",
                    view === index ? "border-ink" : "border-white/70 opacity-75 hover:border-brand/40 hover:opacity-100",
                  )}
                >
                  <Image src={displayImage} alt="" fill sizes="44px" className={cn("object-cover", VIEW_STYLES[index])} />
                </button>
              ))}
              <span className="ml-auto inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.12em] text-ink-soft/70 uppercase">
                Quick view
              </span>
            </div>
          </div>
        </div>

        {/* Details panel */}
        <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6 md:h-full md:flex-none md:p-7 md:pt-8">
          <p className="pr-12 text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">
            {product.category}
            <span className="mx-1.5 text-muted/40">/</span>
            <span className="text-brand">{product.brand}</span>
          </p>
          <h2
            id={`quick-view-title-${product.id}`}
            className="mt-2 pr-6 text-[24px] leading-[1.04] font-extrabold tracking-[-0.035em] text-ink sm:text-[28px]"
          >
            {product.name}
          </h2>
          <p className="mt-2 text-[12.5px] leading-relaxed font-semibold text-ink-soft/85">{product.tagline}</p>
          <p className="mt-1.5 line-clamp-3 text-[12px] leading-relaxed text-muted">{product.description}</p>

          <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="flex items-center gap-1.5">
              <span className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={cn(
                      "h-3.5 w-3.5",
                      star <= Math.round(product.rating)
                        ? "fill-[#f5b82e] text-[#f5b82e]"
                        : "fill-[#e9e5f2] text-[#e9e5f2]",
                    )}
                  />
                ))}
              </span>
              <span className="text-[11.5px] font-extrabold text-ink">{product.rating.toFixed(1)}</span>
              <span className="text-[11px] font-medium text-muted">({product.reviewCount} reviews)</span>
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9.5px] font-extrabold",
                inStock ? "bg-emerald-50 text-emerald-700" : "bg-rose text-rose-600",
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", inStock ? "bg-emerald-500" : "bg-rose-500")} />
              {!inStock ? "Sold out" : product.stock <= 12 ? `Only ${product.stock} left` : "In stock"}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span className="text-[26px] leading-none font-extrabold tracking-[-0.035em] text-ink">
              {money(product.price)}
            </span>
            {product.compareAtPrice ? (
              <span className="text-[13px] font-semibold text-muted line-through">{money(product.compareAtPrice)}</span>
            ) : null}
            {discount ? (
              <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-extrabold text-emerald-700">
                −{discount}%
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 text-[10.5px] font-medium text-muted">
            Or 4 × {money(product.price / 4)} interest-free. Tax calculated at checkout.
          </p>

          <div className="my-4 h-px bg-line" />

          {product.colors.length > 0 ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Colour</p>
                <span className="text-[10.5px] font-extrabold text-ink">{activeColor}</span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2.5" role="group" aria-label="Choose a colour">
                {availableColors.map((option) => {
                  const active = option.name === activeColor;
                  return (
                    <button
                      key={option.name}
                      type="button"
                      onClick={() => setColor(option.name)}
                      aria-label={option.name}
                      aria-pressed={active}
                      title={option.name}
                      className={cn(
                        "relative flex h-9 w-9 items-center justify-center rounded-full border-2 bg-white p-[3px] transition-colors duration-200",
                        active ? "border-ink" : "border-transparent hover:border-ink/20",
                      )}
                    >
                      <span
                        className="colour-swatch block h-full w-full rounded-full ring-1 ring-black/10"
                        style={{ backgroundColor: option.hex }}
                      />
                      {active ? (
                        <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-white ring-2 ring-white">
                          <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {product.sizes ? (
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Size</p>
                <span className="text-[10.5px] font-extrabold text-ink">{size}</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Choose a size">
                {product.sizes.map((option) => {
                  const active = option === activeSize;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setSize(option)}
                      aria-pressed={active}
                      className={cn(
                        "h-9 min-w-9 rounded-full border px-3 text-[11px] font-bold transition-colors duration-200",
                        active
                          ? "border-ink bg-ink text-white"
                          : "border-ink/12 bg-white text-ink-soft hover:border-ink/35 hover:bg-paper",
                      )}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Quantity</p>
              <p className="mt-0.5 text-[10px] font-medium text-muted">Up to {maxQty} available</p>
            </div>
            <div className="flex h-11 w-[140px] items-center justify-between rounded-full border border-ink/12 bg-paper px-1.5">
              <button
                type="button"
                onClick={() => chooseQuantity(quantity - 1)}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-lilac/70 hover:text-brand-deep disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Quantity"
                value={qtyDraft}
                onChange={(event) => updateQtyDraft(event.target.value)}
                onBlur={() => setQtyDraft(String(quantity))}
                onFocus={(event) => event.currentTarget.select()}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.currentTarget.blur();
                }}
                className="h-full w-12 min-w-0 bg-transparent text-center text-[13px] font-extrabold text-ink outline-none"
              />
              <button
                type="button"
                onClick={() => chooseQuantity(quantity + 1)}
                disabled={quantity >= maxQty}
                aria-label="Increase quantity"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-lilac/70 hover:text-brand-deep disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleAdd}
              disabled={!inStock}
              className="btn-solid flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-5 text-[13px] font-extrabold text-white transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4" />
              {inStock ? `Add to bag · ${money(lineTotal)}` : "Sold out"}
            </button>
            {settings.astra.wishlist ? (
              <button
                type="button"
                onClick={() => toggleFavorite(product.id)}
                aria-label={favorite ? `Remove ${product.name} from favourites` : `Save ${product.name} to favourites`}
                aria-pressed={favorite}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-ink/12 bg-white text-ink transition-colors duration-200 hover:border-rose-200 hover:bg-rose-50"
              >
                <Heart className={cn("h-[18px] w-[18px]", favorite && "fill-rose-500 text-rose-500")} />
              </button>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <Link
              href={`/product/${product.slug}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-brand transition hover:text-brand-deep"
            >
              View full details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <span className="text-[10px] font-semibold text-muted">Ships in 24h · Tax at checkout</span>
          </div>

          <div className="mt-4 overflow-hidden rounded-[20px] border border-line bg-white">
            <div className="grid grid-cols-3 divide-x divide-line bg-paper/45">
              {PERKS.map((perk) => {
                const Icon = perk.icon;
                return (
                  <div key={perk.label} className="flex flex-col items-center gap-1 px-2 py-3 text-center">
                    <span className={cn("flex h-8 w-8 items-center justify-center rounded-[10px]", perk.tone)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-[10px] leading-tight font-extrabold text-ink">{perk.label}</span>
                    <span className="text-[8.5px] leading-tight font-bold tracking-[0.08em] text-muted uppercase">
                      {perk.copy}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
