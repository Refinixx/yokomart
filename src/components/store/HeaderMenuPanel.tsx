"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgePercent,
  Check,
  Cpu,
  Footprints,
  Gift,
  Headphones,
  Lamp,
  Shirt,
  Sparkles,
  Tag,
  Truck,
  Watch,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { PRODUCTS } from "@/lib/products";
import { cn, whole } from "@/lib/format";
import { useCurrency } from "@/lib/use-currency";
import type { Product } from "@/lib/types";

export type HeaderMenuId = "shop" | "new" | "tech" | "deals";

const CATEGORIES = [
  { label: "New in", href: "/shop?category=new", icon: Sparkles },
  { label: "Deals", href: "/shop?category=deals", icon: BadgePercent },
  { label: "Tech", href: "/shop?category=tech", icon: Cpu },
  { label: "Audio", href: "/shop?category=audio", icon: Headphones },
  { label: "Fashion", href: "/shop?category=fashion", icon: Shirt },
  { label: "Footwear", href: "/shop?category=footwear", icon: Footprints },
  { label: "Home", href: "/shop?category=home", icon: Lamp },
  { label: "Accessories", href: "/shop?category=accessories", icon: Watch },
];

const EDITS = [
  {
    title: "The Desk Edit",
    copy: "Quiet keyboards, warm light, focused sound.",
    href: "/shop?category=tech",
    image: "/products/tactile-keyboard.jpg",
    tone: "from-[#efe9ff] to-[#f6f2ff]",
    cta: "Shop tech",
  },
  {
    title: "Easy Layers",
    copy: "Fleece, bombers and the sneakers you'll live in.",
    href: "/shop?category=fashion",
    image: "/products/nimbus-hoodie.jpg",
    tone: "from-[#ffeadb] to-[#fff5ee]",
    cta: "Shop fashion",
  },
  {
    title: "Home & Ritual",
    copy: "Soft light, grounding scent, a chair worth keeping.",
    href: "/shop?category=home",
    image: "/products/form-chair.jpg",
    tone: "from-[#e2f5eb] to-[#f2fbf7]",
    cta: "Shop home",
  },
];

function MiniProduct({ product, note }: { product: Product; note?: string }) {
  return (
    <Link
      href={`/product/${product.slug}`}
      className="group flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-paper"
    >
      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-mist">
        <Image
          src={product.image}
          alt=""
          fill
          sizes="48px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-extrabold text-ink transition group-hover:text-brand">
          {product.name}
        </span>
        <span className="mt-0.5 block truncate text-[10.5px] font-semibold text-muted">
          {product.brand} · {product.category}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-xs font-extrabold text-ink">{whole(product.price)}</span>
        {note ? <span className="mt-0.5 block text-[9.5px] font-extrabold text-brand">{note}</span> : null}
      </span>
    </Link>
  );
}

export default function HeaderMenuPanel({ menu, onClose }: { menu: HeaderMenuId; onClose: () => void }) {
  useCurrency();
  const { pushToast } = useStore();

  if (menu === "shop") {
    return (
      <div className="grid grid-cols-[290px_minmax(0,1fr)] gap-5 p-5">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2 px-2">
            <p className="text-[10px] font-extrabold tracking-[0.16em] whitespace-nowrap text-muted uppercase">
              Browse the store
            </p>
            <Link
              href="/shop"
              onClick={onClose}
              className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-extrabold whitespace-nowrap text-brand transition hover:text-brand-deep"
            >
              View all
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-x-1 gap-y-1">
            {CATEGORIES.map((category) => {
              const Icon = category.icon;
              return (
                <Link
                  key={category.label}
                  href={category.href}
                  onClick={onClose}
                  className="group flex items-center gap-2 rounded-xl px-2 py-2.5 transition hover:bg-paper"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-lilac text-brand-deep transition group-hover:bg-brand group-hover:text-white">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-[11.5px] font-bold whitespace-nowrap text-ink-soft transition group-hover:text-ink">
                    {category.label}
                  </span>
                </Link>
              );
            })}
          </div>
          <Link
            href="/shop?category=deals"
            onClick={onClose}
            className="mt-2.5 flex items-center gap-2.5 rounded-2xl bg-night px-3.5 py-3 text-white transition hover:bg-forest"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-butter">
              <Gift className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11.5px] font-extrabold">15% off your first order</span>
              <span className="block text-[10px] font-medium text-white/55">Use WELCOME15 at checkout</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white/60" />
          </Link>
        </div>

        <div className="min-w-0 border-l border-line pl-5">
          <p className="px-2 text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Curated edits</p>
          <div className="mt-2.5 space-y-2">
            {EDITS.map((edit) => (
              <Link
                key={edit.title}
                href={edit.href}
                onClick={onClose}
                className={cn(
                  "group flex items-center gap-3 rounded-2xl border border-white bg-gradient-to-br p-2.5 transition-colors duration-300 hover:border-white",
                  edit.tone,
                )}
              >
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 border-white/80 bg-mist shadow-sm">
                  <Image src={edit.image} alt="" fill sizes="48px" className="object-cover transition duration-500 group-hover:scale-105" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-extrabold tracking-[-0.01em] text-ink">{edit.title}</span>
                  <span className="mt-0.5 block truncate text-[10.5px] font-medium text-ink-soft/70">{edit.copy}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 pr-1 text-[10px] font-extrabold whitespace-nowrap text-brand-deep">
                  {edit.cta}
                  <ArrowUpRight className="h-3 w-3 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-paper px-3 py-2.5 text-[10.5px] font-semibold text-ink-soft">
            <Truck className="h-3.5 w-3.5 shrink-0 text-brand" />
            Express delivery across all 36 states + FCT · 30-day free returns
          </div>
        </div>
      </div>
    );
  }

  if (menu === "new") {
    const fresh = PRODUCTS.filter((product) => product.isNew).slice(0, 3);
    return (
      <div className="p-4">
        <div className="flex items-center justify-between px-2 pb-1.5">
          <p className="text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Just landed</p>
          <span className="inline-flex items-center gap-1 rounded-full bg-lilac px-2.5 py-1 text-[9.5px] font-extrabold text-brand-deep">
            <Sparkles className="h-3 w-3" />
            Fresh this week
          </span>
        </div>
        <div className="space-y-0.5">
          {fresh.map((product) => (
            <MiniProduct key={product.id} product={product} note={product.isNew ? "New" : undefined} />
          ))}
        </div>
        <div className="mt-2 border-t border-line px-1 pt-3">
          <Link
            href="/shop?category=new"
            onClick={onClose}
            className="flex items-center justify-between rounded-xl bg-paper px-3.5 py-2.5 text-[11.5px] font-extrabold text-ink transition hover:bg-lilac"
          >
            See everything new
            <ArrowRight className="h-3.5 w-3.5 text-brand" />
          </Link>
        </div>
      </div>
    );
  }

  if (menu === "tech") {
    const tech = PRODUCTS.filter((product) => product.category === "Tech").slice(0, 4);
    return (
      <div className="p-4">
        <div className="flex items-center justify-between px-2 pb-1.5">
          <div>
            <p className="text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Tech</p>
            <p className="mt-0.5 text-[11px] font-semibold text-ink-soft/70">Work smarter, play louder, carry lighter.</p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lilac text-brand-deep">
            <Cpu className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-1.5 space-y-0.5">
          {tech.map((product) => (
            <MiniProduct key={product.id} product={product} />
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2 border-t border-line px-1 pt-3">
          <Link
            href="/shop?category=tech"
            onClick={onClose}
            className="flex flex-1 items-center justify-between rounded-xl bg-paper px-3.5 py-2.5 text-[11.5px] font-extrabold text-ink transition hover:bg-lilac"
          >
            Shop all tech
            <ArrowRight className="h-3.5 w-3.5 text-brand" />
          </Link>
        </div>
      </div>
    );
  }

  const deals = PRODUCTS.filter((product) => product.compareAtPrice).slice(0, 3);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText("WELCOME15");
    } catch {
      // Clipboard access may be blocked; still show confirmation.
    }
    pushToast("Code copied", "Use WELCOME15 at checkout for 15% off your first order.", "success");
  };

  return (
    <div className="grid grid-cols-[200px_minmax(0,1fr)] gap-4 p-4">
      <div className="gradient-brand-soft relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white p-4">
        <div className="absolute -top-8 -right-8 h-24 w-24 rounded-full border border-brand/10" />
        <div className="relative">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-brand shadow-sm">
            <Tag className="h-4 w-4" />
          </span>
          <p className="mt-3 text-[15px] leading-[1.12] font-extrabold tracking-[-0.02em] text-ink">
            15% off your first order
          </p>
          <p className="mt-1.5 text-[10.5px] leading-relaxed font-medium text-ink-soft/70">
            Good design, better prices. Stack it with zone-based delivery across Nigeria.
          </p>
        </div>
        <div className="relative mt-4">
          <button
            type="button"
            onClick={copyCode}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-dashed border-brand/35 bg-white/80 px-3 py-2.5 text-[11px] font-extrabold tracking-[0.08em] text-brand-deep transition hover:border-brand hover:bg-white"
          >
            WELCOME15
            <span className="inline-flex items-center gap-1 text-[9.5px] text-ink-soft">
              <Check className="h-3 w-3 text-brand" />
              Copy
            </span>
          </button>
          <Link
            href="/shop?category=deals"
            onClick={onClose}
            className="mt-2 flex items-center justify-between text-[10.5px] font-extrabold text-brand-deep transition hover:text-ink"
          >
            Shop all deals
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
      <div className="min-w-0">
        <p className="px-2 pb-1 text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Popular deals</p>
        <div className="space-y-0.5">
          {deals.map((product) => {
            const percent =
              product.compareAtPrice && product.compareAtPrice > product.price
                ? Math.round((1 - product.price / product.compareAtPrice) * 100)
                : 0;
            return (
              <Link
                key={product.id}
                href={`/product/${product.slug}`}
                onClick={onClose}
                className="group flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-paper"
              >
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-mist">
                  <Image src={product.image} alt="" fill sizes="48px" className="object-cover transition duration-500 group-hover:scale-105" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-extrabold text-ink transition group-hover:text-brand">
                    {product.name}
                  </span>
                  <span className="mt-1 flex items-center gap-2">
                    <span className="text-xs font-extrabold text-ink">{whole(product.price)}</span>
                    {product.compareAtPrice ? (
                      <span className="text-[10.5px] font-medium text-muted line-through">
                        {whole(product.compareAtPrice)}
                      </span>
                    ) : null}
                  </span>
                </span>
                {percent > 0 ? (
                  <span className="shrink-0 rounded-full bg-rose px-2.5 py-1 text-[10px] font-extrabold text-rose-600">
                    −{percent}%
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
