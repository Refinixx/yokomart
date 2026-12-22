"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Heart,
  Minus,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  X,
} from "lucide-react";
import Logo from "@/components/brand/Logo";
import ProductCard, { BadgePill } from "@/components/store/ProductCard";
import { useStore } from "@/components/providers/StoreProvider";
import { useCatalog } from "@/lib/store-catalog";
import { cn, discountPercent, money } from "@/lib/format";
import { currentTimeLabel, triggerEmail } from "@/lib/email-trigger";
import { watchStock } from "@/lib/stock-watch";
import { useCurrency } from "@/lib/use-currency";
import type { Product } from "@/lib/types";

const RATING_BARS = [
  { stars: 5, share: 82 },
  { stars: 4, share: 12 },
  { stars: 3, share: 4 },
  { stars: 2, share: 1 },
  { stars: 1, share: 1 },
];

const REVIEWS = [
  {
    name: "Jamie K.",
    initials: "JK",
    tone: "bg-lilac text-brand-deep",
    date: "Dec 12, 2026",
    title: "Even better than I expected",
    body: "Exactly as described and the quality feels far above the price. Arrived in two days, beautifully packaged. Would absolutely buy again.",
  },
  {
    name: "Priya S.",
    initials: "PS",
    tone: "bg-peach text-orange-700",
    date: "Dec 4, 2026",
    title: "Part of my daily routine now",
    body: "I waited a few weeks before reviewing and it's held up perfectly. Thoughtful details everywhere, and support answered my question in minutes.",
  },
];

const VIEW_STYLES = [
  "scale-100 object-center",
  "scale-[1.5] object-[28%_38%]",
  "scale-[1.28] object-[72%_62%]",
];

interface ProductDetailProps {
  product: Product;
  related: Product[];
}

function filmSource(url: string): { kind: "video" | "iframe"; src: string } | null {
  const value = url.trim();
  if (!value) return null;
  const youtube = value.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i);
  if (youtube) return { kind: "iframe", src: `https://www.youtube.com/embed/${youtube[1]}?autoplay=1&rel=0` };
  const vimeo = value.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeo) return { kind: "iframe", src: `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1` };
  return { kind: "video", src: value };
}

export default function ProductDetail({ product, related }: ProductDetailProps) {
  useCurrency();
  const router = useRouter();
  const { addToCart, closeCart, toggleFavorite, isFavorite, openCart, cartCount, settings } = useStore();
  const { products: catalogProducts } = useCatalog();
  const [color, setColor] = useState(product.colors[0]?.name ?? "");
  const [size, setSize] = useState(product.sizes?.[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [qtyDraft, setQtyDraft] = useState("1");
  const [view, setView] = useState(0);
  const [filmOpen, setFilmOpen] = useState(false);
  const [openSection, setOpenSection] = useState<string | null>("details");
  const [watchEmail, setWatchEmail] = useState("");
  const [watchDone, setWatchDone] = useState(false);
  const [watchError, setWatchError] = useState("");

  useEffect(() => {
    if (!filmOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFilmOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [filmOpen]);

  const favorite = isFavorite(product.id);
  const discount = discountPercent(product.price, product.compareAtPrice);
  const maxQty = Math.max(1, product.stock);
  const availableColors = product.colors.filter((option, index) => index === 0 || Boolean(option.image));
  const selectedColor = availableColors.find((option) => option.name === color) ?? availableColors[0];
  const activeColor = selectedColor?.name ?? "";
  const activeSize = product.sizes?.includes(size) ? size : (product.sizes?.[0] ?? "");
  const displayImage = selectedColor?.image || product.image;
  const film = product.video ? filmSource(product.video) : null;
  const quickQtyOptions = Array.from({ length: Math.min(5, maxQty) }, (_, index) => index + 1);
  const chooseQuantity = (next: number) => {
    const clamped = Math.max(1, Math.min(maxQty, Number.isFinite(next) ? Math.round(next) : 1));
    setQuantity(clamped);
    setQtyDraft(String(clamped));
  };
  const updateQtyDraft = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 5);
    setQtyDraft(digits);
    if (digits) {
      setQuantity(Math.max(1, Math.min(maxQty, Number(digits))));
    }
  };
  const resetQtyDraft = () => setQtyDraft(String(quantity));
  const timeline = catalogProducts.length > 0 ? catalogProducts : [product];
  const foundIndex = timeline.findIndex((item) => item.id === product.id);
  const index = foundIndex >= 0 ? foundIndex : 0;
  const prevProduct = timeline[(index - 1 + timeline.length) % timeline.length] ?? product;
  const nextProduct = timeline[(index + 1) % timeline.length] ?? product;
  const inStock = product.stock > 0;

  const add = () => addToCart(product.id, quantity, { color: activeColor, size: product.sizes ? activeSize : undefined });

  const joinStockWatch = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = watchEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setWatchError("Enter a valid email address.");
      return;
    }
    const origin = window.location.origin;
    const name = clean.split("@")[0].split(/[._-]/)[0] || "there";
    watchStock({ productId: product.id, productName: product.name, email: clean });
    setWatchDone(true);
    setWatchError("");
    triggerEmail("stock_watch_confirmation", clean, {
      toName: name,
      vars: {
        appUrl: origin,
        email: clean,
        firstName: name,
        customerName: name,
        productName: product.name,
        productPrice: product.price,
        productUrl: `${origin}/product/${product.slug}`,
        time: currentTimeLabel(),
      },
      source: "product-stock-watch",
    });
  };

  const buyNow = () => {
    addToCart(product.id, quantity, { color: activeColor, size: product.sizes ? activeSize : undefined });
    closeCart();
    router.push("/checkout");
  };

  const sections = [
    {
      id: "details",
      title: "Details & materials",
      content: (
        <div>
          <p className="text-[13px] leading-relaxed text-ink-soft">{product.description}</p>
          <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
            {product.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-[12.5px] font-medium text-ink-soft">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" strokeWidth={2.6} />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      ),
    },
    {
      id: "specs",
      title: "Specifications",
      content: (
        <dl className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
          {product.specs.map((spec) => (
            <div key={spec.label} className="rounded-xl bg-[#f6f5f3] px-3.5 py-3">
              <dt className="text-[9.5px] font-extrabold tracking-[0.12em] text-muted uppercase">{spec.label}</dt>
              <dd className="mt-0.5 text-[12.5px] font-bold text-ink">{spec.value}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    {
      id: "shipping",
      title: "Shipping & returns",
      content: (
        <div className="space-y-2.5 text-[13px] leading-relaxed text-ink-soft">
          <p>
            Delivery fees are calculated by Nigeria zone at checkout (standard and express). Orders placed before 2pm WAT ship the
            same business day.
          </p>
          <p>
            Not quite right? Return it within 30 days in its original condition for a full refund — returns are
            always free.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-[11.5px] font-extrabold">
            <Link href="/privacy#shipping" className="text-brand underline decoration-brand/30 underline-offset-2 transition hover:decoration-brand">
              Read the Shipping Policy
            </Link>
            <Link href="/privacy#returns" className="text-brand underline decoration-brand/30 underline-offset-2 transition hover:decoration-brand">
              Read the Return Policy
            </Link>
          </div>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="px-4 pt-5 pb-10 md:px-6 md:pt-6 xl:px-8">
        {/* Editorial top bar */}
        <div className="flex items-center justify-between gap-3 rounded-full border border-line bg-white/70 px-4 py-2.5 backdrop-blur md:px-5">
          <Link href="/shop" className="flex min-w-0 items-center gap-2.5">
            <Logo compact href={null} className="h-5 md:h-[22px]" />
            <span className="hidden text-[11px] font-semibold text-muted sm:inline">/ {product.brand}</span>
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-[10.5px] font-extrabold tracking-[0.14em] text-ink uppercase transition hover:text-brand"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <button
            type="button"
            onClick={openCart}
            className="relative flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white transition hover:bg-brand"
            aria-label={`Open bag${cartCount > 0 ? `, ${cartCount} items` : ""}`}
          >
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 ? (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-lime px-1 text-[9px] font-extrabold text-forest-deep">
                {cartCount}
              </span>
            ) : null}
          </button>
        </div>

        <div className="mt-6 grid gap-7 lg:grid-cols-[270px_minmax(0,1fr)_230px] lg:gap-8 xl:grid-cols-[310px_minmax(0,1fr)_250px] xl:gap-12">
          {/* Left: story */}
          <div className="order-2 flex flex-col lg:order-1">
            <p className="text-[10px] font-extrabold tracking-[0.18em] text-muted uppercase">
              {product.category} — <span className="text-brand">{product.brand}</span>
            </p>
            <h1 className="mt-3 text-[30px] leading-[1.02] font-extrabold tracking-[-0.045em] text-ink md:text-[36px] xl:text-[42px]">
              {product.name}
            </h1>
            <p className="mt-3 text-[13px] leading-relaxed font-semibold text-ink-soft/85">{product.tagline}</p>
            <p className="mt-2.5 line-clamp-4 text-[12.5px] leading-relaxed text-muted">{product.description}</p>

            <div className="mt-5 flex items-center gap-2">
              {VIEW_STYLES.map((_, viewIndex) => (
                <button
                  key={viewIndex}
                  type="button"
                  onClick={() => setView(viewIndex)}
                  aria-label={`View ${viewIndex + 1} of ${product.name}`}
                  aria-pressed={view === viewIndex}
                  className={cn(
                    "relative h-12 w-12 overflow-hidden rounded-xl border-2 bg-mist transition",
                    view === viewIndex ? "border-ink" : "border-transparent opacity-70 hover:opacity-100",
                  )}
                >
                  <Image src={displayImage} alt="" fill sizes="48px" className={cn("object-cover", VIEW_STYLES[viewIndex])} />
                </button>
              ))}
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ink text-[11px] font-extrabold text-white">
                +3
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-[10.5px] font-bold text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-brand" /> Ships in 24h
              </span>
              <span className="inline-flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5 text-brand" /> 30-day free returns
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-brand" /> 2-year warranty
              </span>
            </div>
          </div>

          {/* Center: product image */}
          <div className="order-1 lg:order-2">
            <div className="relative aspect-square overflow-hidden rounded-[32px] bg-[#eae9e6]">
              <Image
                key={`${displayImage}-${view}`}
                src={displayImage}
                alt={`${product.name} — ${activeColor}`}
                fill
                priority
                sizes="(max-width: 1023px) 100vw, 50vw"
                className={cn("animate-fade-in object-cover transition duration-700 ease-out", VIEW_STYLES[view])}
              />
              {film ? (
                <span className="glass absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-extrabold tracking-[0.06em] text-ink uppercase">
                  <Play className="h-3 w-3 fill-ink" />
                  Film
                </span>
              ) : null}
              {product.badge ? (
                <BadgePill badge={product.badge} className="absolute top-4 left-4 !px-3.5 !py-1.5 !text-xs" />
              ) : null}
              {settings.astra.wishlist ? (
                <button
                  type="button"
                  onClick={() => toggleFavorite(product.id)}
                  aria-label={favorite ? "Remove from favourites" : "Save to favourites"}
                  aria-pressed={favorite}
                  className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-ink shadow-[0_10px_24px_-12px_rgba(20,15,60,0.45)] backdrop-blur transition hover:scale-105"
                >
                  <Heart className={cn("h-5 w-5", favorite ? "fill-rose-500 text-rose-500" : "text-ink")} strokeWidth={2} />
                </button>
              ) : null}
              <span className="glass absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10.5px] font-extrabold tracking-[0.04em] text-ink shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {product.sold}+ sold
              </span>
            </div>
          </div>

          {/* Right: controls */}
          <div className="order-3">
            {product.sizes ? (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Size</p>
                  <span className="text-[10px] font-bold text-muted">
                    Selected: <span className="text-ink">{activeSize}</span>
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {product.sizes.map((option) => {
                    const active = option === activeSize;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setSize(option)}
                        aria-pressed={active}
                        className={cn(
                          "h-10 min-w-10 rounded-full border px-3.5 text-[11.5px] font-bold transition-colors duration-200",
                          active
                            ? "border-ink bg-ink text-white"
                            : "border-ink/15 bg-white/60 text-ink-soft hover:border-ink/40",
                        )}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className={product.sizes ? "mt-4" : undefined}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Quantity</p>
                <span className="text-[10px] font-bold text-muted">
                  Up to {maxQty} available
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {quickQtyOptions.map((option) => {
                  const active = option === quantity;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => chooseQuantity(option)}
                      aria-pressed={active}
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-full border text-xs font-extrabold transition-colors duration-200",
                        active
                          ? "border-ink bg-ink text-white"
                          : "border-ink/12 bg-white/60 text-ink-soft hover:border-ink/35 hover:bg-white",
                      )}
                    >
                      {option}
                    </button>
                  );
                })}
                {quantity > 5 ? (
                  <span className="inline-flex h-9 items-center rounded-full bg-lilac px-3 text-[10.5px] font-extrabold text-brand-deep">
                    Qty {quantity}
                  </span>
                ) : null}
              </div>

              <div className="mt-2.5 flex h-11 items-center justify-between rounded-[14px] border border-ink/12 bg-white/70 px-1.5">
                <button
                  type="button"
                  onClick={() => chooseQuantity(quantity - 1)}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-lilac/60 hover:text-brand-deep disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Quantity"
                  value={qtyDraft}
                  onChange={(event) => updateQtyDraft(event.target.value)}
                  onBlur={resetQtyDraft}
                  onFocus={(event) => event.currentTarget.select()}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                  }}
                  className="h-full w-full min-w-0 bg-transparent text-center text-[13px] font-extrabold text-ink outline-none"
                />
                <button
                  type="button"
                  onClick={() => chooseQuantity(quantity + 1)}
                  disabled={quantity >= maxQty}
                  aria-label="Increase quantity"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-lilac/60 hover:text-brand-deep disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              {maxQty > 5 ? (
                <p className="mt-1.5 text-[10px] leading-relaxed font-medium text-muted">
                  Pick a quick amount or enter any quantity up to {maxQty}.
                </p>
              ) : null}
            </div>

            <div className="my-5 h-px bg-ink/10" />

            <p className="text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Reviews</p>
            <a href="#reviews" className="mt-2 flex items-center gap-2 text-[11.5px] font-bold text-ink">
              <span className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={cn(
                      "h-3.5 w-3.5",
                      star <= Math.round(product.rating)
                        ? "fill-[#f5b82e] text-[#f5b82e]"
                        : "fill-[#e5e2ea] text-[#e5e2ea]",
                    )}
                  />
                ))}
              </span>
              {product.rating}
              <span className="font-medium text-muted">({product.reviewCount})</span>
            </a>

            <div className="my-5 h-px bg-ink/10" />

            <p className="text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Price</p>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <span className="text-[24px] leading-none font-extrabold tracking-[-0.035em] text-ink">
                {money(product.price)}
              </span>
              {product.compareAtPrice ? (
                <span className="text-xs font-semibold text-muted line-through">{money(product.compareAtPrice)}</span>
              ) : null}
            </div>
            {product.compareAtPrice && discount ? (
              <p className="mt-1.5 text-[10.5px] font-extrabold text-[#d9712f]">
                Save {discount}% · or 4 × {money(product.price / 4)} interest-free
              </p>
            ) : (
              <p className="mt-1.5 text-[10.5px] font-medium text-muted">
                Or 4 × {money(product.price / 4)} interest-free. Tax calculated at checkout.
              </p>
            )}

            <div className="my-5 h-px bg-ink/10" />

            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Colour</p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white/75 px-2.5 py-1 text-[10.5px] font-extrabold text-ink">
                <span
                  className="colour-swatch h-2.5 w-2.5 rounded-full ring-1 ring-black/10"
                  style={{ backgroundColor: selectedColor?.hex ?? "#d9d9d9" }}
                />
                {activeColor}
              </span>
            </div>
            <div className="mt-2.5 space-y-2" role="group" aria-label="Choose a colour">
              {availableColors.map((option) => {
                const active = option.name === activeColor;
                return (
                  <button
                    key={option.name}
                    type="button"
                    onClick={() => {
                      setColor(option.name);
                      setView(0);
                    }}
                    aria-pressed={active}
                    title={option.name}
                    className={cn(
                      "group flex w-full items-center gap-3 rounded-[16px] border p-2 pr-3 text-left transition-colors duration-200",
                      active
                        ? "border-ink bg-white"
                        : "border-ink/10 bg-white/55 hover:border-ink/30 hover:bg-white",
                    )}
                  >
                    <span
                      className={cn(
                        "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border bg-white transition-colors duration-200",
                        active ? "border-ink" : "border-ink/10 group-hover:border-ink/25",
                      )}
                    >
                      <span
                        className="colour-swatch relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full ring-1 ring-black/5"
                        style={{ backgroundColor: option.hex }}
                      >
                        {option.image ? (
                          <Image src={option.image} alt="" fill sizes="32px" className="object-cover" />
                        ) : null}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11.5px] font-extrabold text-ink">{option.name}</span>
                      <span
                        className={cn(
                          "mt-0.5 block text-[9px] font-extrabold tracking-[0.12em] uppercase",
                          active ? "text-brand" : "text-muted",
                        )}
                      >
                        {active ? "Selected" : "Tap to select"}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
                        active ? "border-ink bg-ink text-white" : "border-ink/15 bg-white text-transparent",
                      )}
                    >
                      <Check className="h-3 w-3" strokeWidth={3.5} />
                    </span>
                  </button>
                );
              })}
            </div>

            {!inStock ? (
              <div className="mt-5 rounded-2xl border border-rose-100 bg-rose/60 p-3.5">
                <p className="rounded-xl bg-rose px-3 py-2 text-[11px] font-bold text-rose-600">Sold out — back soon</p>
                {watchDone ? (
                  <p className="mt-2.5 text-[10.5px] leading-relaxed font-bold text-emerald-700">
                    You&apos;re on the list — we&apos;ll email you the moment {product.name} is back in stock.
                  </p>
                ) : (
                  <form onSubmit={joinStockWatch} className="mt-2.5 space-y-2">
                    <label className="block">
                      <span className="sr-only">Email for back-in-stock alert</span>
                      <input
                        type="email"
                        value={watchEmail}
                        onChange={(event) => {
                          setWatchEmail(event.target.value);
                          if (watchError) setWatchError("");
                        }}
                        placeholder="Email me when it's back"
                        autoComplete="email"
                        className="h-10 w-full rounded-xl border border-line bg-white px-3.5 text-[11.5px] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-muted/70 focus:border-brand/50"
                      />
                    </label>
                    {watchError ? <p className="text-[10.5px] font-semibold text-rose-500">{watchError}</p> : null}
                    <button
                      type="submit"
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 text-[11px] font-extrabold text-white transition hover:bg-brand"
                    >
                      Notify me when back
                    </button>
                  </form>
                )}
              </div>
            ) : product.stock <= 12 ? (
              <p className="mt-5 text-[10.5px] font-bold text-[#d9712f]">
                Only {product.stock} left in stock — selling fast
              </p>
            ) : (
              <p className="mt-5 text-[10.5px] font-bold text-emerald-700">In stock and ready to ship</p>
            )}
          </div>
        </div>

        {/* Bottom action bar */}
        <div className={cn("mt-7 flex flex-wrap items-center gap-3 rounded-[24px] border border-white bg-white p-3 shadow-[0_26px_60px_-38px_rgba(35,30,80,0.4)] xl:gap-4", settings.astra.stickyAddToCart && "md:sticky md:bottom-4 md:z-30")}>
          {film ? (
            <button
              type="button"
              onClick={() => setFilmOpen(true)}
              className="flex items-center gap-2.5 rounded-full px-1.5 py-1.5 pr-3 transition hover:bg-[#f5f4f1]"
              aria-label={`Play ${product.name} film`}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 text-ink">
                <Play className="ml-0.5 h-3.5 w-3.5 fill-ink" />
              </span>
              <span className="hidden text-[10.5px] font-extrabold tracking-[0.1em] text-ink uppercase sm:inline">
                Play film
              </span>
            </button>
          ) : null}

          <div className="flex items-center gap-1.5">
            <Link
              href={`/product/${prevProduct.slug}`}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f4f3f0] text-ink transition hover:bg-lilac hover:text-brand-deep"
              aria-label={`Previous product: ${prevProduct.name}`}
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <Link
              href={`/product/${nextProduct.slug}`}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f4f3f0] text-ink transition hover:bg-lilac hover:text-brand-deep"
              aria-label={`Next product: ${nextProduct.name}`}
            >
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mx-auto flex min-w-[130px] flex-1 flex-col items-center gap-1.5 px-2">
            <span className="text-[10px] font-extrabold tracking-[0.16em] text-ink">
              {String(index + 1).padStart(2, "0")} — {String(timeline.length).padStart(2, "0")}
            </span>
            <span className="block h-[2px] w-full max-w-[240px] overflow-hidden rounded-full bg-ink/10">
              <span
                className="block h-full rounded-full bg-ink transition-[width] duration-500"
                style={{ width: `${((index + 1) / timeline.length) * 100}%` }}
              />
            </span>
          </div>

          <div className="flex flex-1 items-center gap-2.5 sm:flex-none">
            <button
              type="button"
              onClick={add}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[14px] bg-ink px-6 text-[11.5px] font-extrabold tracking-[0.1em] text-white uppercase transition hover:bg-brand active:scale-[0.99] sm:flex-none sm:px-8"
            >
              <ShoppingBag className="h-4 w-4" />
              Add to cart
            </button>
            <button
              type="button"
              onClick={buyNow}
              className="hidden h-12 items-center justify-center rounded-[14px] border border-ink/15 px-5 text-[11.5px] font-extrabold tracking-[0.08em] text-ink uppercase transition hover:border-brand/40 hover:text-brand lg:inline-flex"
            >
              Buy now
            </button>
            {settings.astra.wishlist ? (
              <button
                type="button"
                onClick={() => toggleFavorite(product.id)}
                aria-label={favorite ? "Remove from favourites" : "Save to favourites"}
                aria-pressed={favorite}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-ink/15 text-ink transition hover:border-rose-200 hover:bg-rose-50"
              >
                <Heart className={cn("h-[18px] w-[18px]", favorite ? "fill-rose-500 text-rose-500" : "text-ink")} />
              </button>
            ) : null}
          </div>
        </div>

        {/* Details + services */}
        <div className="mt-10 grid gap-5 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="overflow-hidden rounded-[28px] border border-line bg-white">
            {sections.map((section) => {
              const open = openSection === section.id;
              return (
                <div key={section.id} className="border-b border-line last:border-b-0">
                  <button
                    type="button"
                    onClick={() => setOpenSection(open ? null : section.id)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4.5 text-left transition hover:bg-[#faf9f7] md:px-6"
                  >
                    <span className="text-[13.5px] font-extrabold tracking-[-0.01em] text-ink">{section.title}</span>
                    <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted transition", open && "rotate-180 text-brand")} />
                  </button>
                  {open ? <div className="animate-fade-in px-5 pb-5 md:px-6">{section.content}</div> : null}
                </div>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: Truck, title: "Zone-based delivery", copy: "Standard & express fees shown at checkout.", tone: "bg-sky text-blue-700" },
              { icon: RotateCcw, title: "30-day free returns", copy: "Changed your mind? Send it back on us.", tone: "bg-peach text-orange-600" },
              { icon: ShieldCheck, title: "2-year warranty", copy: "Covered against defects, handled by real people.", tone: "bg-mint text-emerald-700" },
              { icon: Sparkles, title: "Yoka Club perks", copy: "Earn points on every order and unlock early drops.", tone: "bg-lilac text-brand-deep" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-[22px] border border-line bg-white p-4">
                  <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", item.tone)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <p className="mt-3 text-[12.5px] font-extrabold text-ink">{item.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed font-medium text-muted">{item.copy}</p>
                </div>
              );
            })}
            <div className="rounded-[22px] border border-line bg-white p-4 sm:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-extrabold text-ink">
                  {product.stock <= 12 ? (
                    <>
                      Only <span className="text-[#d9712f]">{product.stock} left</span> — selling fast
                    </>
                  ) : (
                    "In stock and ready to ship"
                  )}
                </p>
                <span className="text-[10.5px] font-semibold text-muted">Ships in 24h</span>
              </div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#f1efec]">
                <div
                  className={cn(
                    "h-full rounded-full",
                    product.stock <= 9 ? "bg-gradient-to-r from-[#ffb26b] to-[#ff7a59]" : "gradient-brand",
                  )}
                  style={{ width: `${Math.min(100, Math.max(12, (product.stock / 30) * 100))}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Reviews */}
        <section id="reviews" className="mt-12 scroll-mt-28 border-t border-line pt-10">
          <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-10">
            <div className="rounded-[28px] border border-line bg-white p-6">
              <span className="eyebrow-pill">Shopper reviews</span>
              <div className="mt-3 flex items-end gap-3">
                <span className="text-[48px] leading-none font-extrabold tracking-[-0.05em] text-ink">
                  {product.rating}
                </span>
                <div className="pb-1">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={cn(
                          "h-4 w-4",
                          star <= Math.round(product.rating)
                            ? "fill-[#f5b82e] text-[#f5b82e]"
                            : "fill-[#e9e5f2] text-[#e9e5f2]",
                        )}
                      />
                    ))}
                  </div>
                  <p className="mt-1 text-[11.5px] font-semibold text-muted">Based on {product.reviewCount} reviews</p>
                </div>
              </div>
              <div className="mt-5 space-y-2">
                {RATING_BARS.map((bar) => (
                  <div key={bar.stars} className="flex items-center gap-3 text-[11px] font-bold text-muted">
                    <span className="w-7">{bar.stars} ★</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-mist">
                      <span className="block h-full rounded-full bg-butter" style={{ width: `${bar.share}%` }} />
                    </span>
                    <span className="w-8 text-right">{bar.share}%</span>
                  </div>
                ))}
              </div>
              <p className="mt-5 rounded-2xl bg-paper p-3.5 text-[11.5px] leading-relaxed font-medium text-muted">
                <span className="font-extrabold text-ink">98%</span> of shoppers would recommend this to a friend.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {REVIEWS.map((review) => (
                <article
                  key={review.name}
                  className="flex flex-col rounded-[24px] border border-line bg-white p-5 shadow-[0_20px_44px_-38px_rgba(30,20,90,0.45)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className={`flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-extrabold ${review.tone}`}>
                        {review.initials}
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-ink">{review.name}</p>
                        <p className="text-[10.5px] font-semibold text-emerald-700">Verified buyer</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} className="h-3 w-3 fill-[#f5b82e] text-[#f5b82e]" />
                      ))}
                    </div>
                  </div>
                  <h3 className="mt-4 text-sm font-extrabold text-ink">{review.title}</h3>
                  <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-ink-soft/85">{review.body}</p>
                  <p className="mt-4 text-[10.5px] font-semibold text-muted">{review.date}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Related */}
      <section className="px-4 pb-12 md:px-6 xl:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="eyebrow-pill">Complete the vibe</span>
            <h2 className="mt-2 text-[26px] leading-[1.05] font-extrabold tracking-[-0.035em] text-ink md:text-[32px]">
              You might also like
            </h2>
          </div>
          <Link
            href="/shop"
            className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2.5 text-xs font-bold text-ink transition hover:border-brand/30 hover:text-brand md:inline-flex"
          >
            View all
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 lg:gap-5">
          {related.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>

      {filmOpen && film && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 z-[320] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`${product.name} film`}>
              <button
                type="button"
                onClick={() => setFilmOpen(false)}
                aria-label="Close film"
                className="absolute inset-0 cursor-default bg-[#0a0812]/80 backdrop-blur-md"
              />
              <div className="animate-modal-pop relative z-10 w-full max-w-4xl overflow-hidden rounded-[26px] border border-white/15 bg-[#0d0b15] text-white shadow-[0_44px_110px_-36px_rgba(0,0,0,0.8)] sm:rounded-[30px]">
                <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[var(--ui-accent-light)]">
                      <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[9px] font-extrabold tracking-[0.16em] text-[var(--ui-accent-light)] uppercase">Product film</p>
                      <p className="truncate text-[13.5px] font-extrabold">{product.name}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFilmOpen(false)}
                    aria-label="Close film"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {film.kind === "iframe" ? (
                  <iframe
                    src={film.src}
                    title={`${product.name} film`}
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                    className="aspect-video w-full bg-black"
                  />
                ) : (
                  <video
                    key={film.src}
                    src={film.src}
                    poster={displayImage}
                    controls
                    autoPlay
                    playsInline
                    className="aspect-video w-full bg-black object-contain"
                  />
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[10px] font-semibold text-white/45 sm:px-5">
                  <span>{product.brand} · {product.name} · {activeColor}</span>
                  <span>Demo product film</span>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
