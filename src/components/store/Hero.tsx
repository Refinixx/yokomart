"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Sparkles, Star, Truck } from "lucide-react";
import { PRODUCT_MAP } from "@/lib/products";
import { cn, money } from "@/lib/format";
import { useCurrency } from "@/lib/use-currency";

const AVATARS = ["/avatars/1.jpg", "/avatars/3.jpg", "/avatars/4.jpg", "/avatars/5.jpg"];

/** Hero products rotate in a continuous loop — every item has a compare-at price so the club chip always shows a real saving. */
const SHOWCASE = ["p-01", "p-03", "p-07", "p-10", "p-13", "p-22"].flatMap((id) => {
  const product = PRODUCT_MAP[id];
  return product ? [product] : [];
});
const ROTATE_MS = 4200;

export default function Hero() {
  useCurrency();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (SHOWCASE.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % SHOWCASE.length);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, []);

  const featured = SHOWCASE[active] ?? PRODUCT_MAP["p-01"];
  const discount = featured.compareAtPrice
    ? Math.round((1 - featured.price / featured.compareAtPrice) * 100)
    : 0;

  return (
    <section className="hidden px-5 pt-6 md:block xl:px-8 xl:pt-8">
      <div className="gradient-brand-soft relative overflow-hidden rounded-[34px] border border-white/80">
        <div className="absolute -top-24 -left-20 h-72 w-72 rounded-full bg-white/55 blur-2xl" />
        <div className="absolute top-10 right-[38%] h-24 w-24 rounded-full border border-brand/15" />
        <div className="absolute bottom-8 left-[42%] hidden h-3 w-3 rounded-full bg-butter lg:block" />

        <div className="relative grid items-center gap-7 p-6 md:grid-cols-[1.04fr_0.96fr] md:p-7 lg:p-9 xl:p-12">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white bg-white/75 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.02em] text-brand-deep shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              The December edit is here
            </span>
            <h1 className="text-balance mt-4 text-[34px] leading-[0.98] font-extrabold tracking-[-0.05em] text-ink sm:text-[38px] md:mt-5 md:text-[40px] lg:text-[46px] xl:text-[56px]">
              Good design.
              <br />
              Good prices.
              <br />
              <span className="font-serif text-[1.12em] leading-[0.9] font-normal tracking-[-0.02em] text-brand italic">
                All in one place.
              </span>
            </h1>
            <p className="mt-4 max-w-md text-[13px] leading-relaxed text-ink-soft md:mt-5 lg:text-[15px]">
              Thoughtfully chosen tech, audio, fashion and home essentials — curated by people who care about
              the details, priced so you can say yes.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 md:mt-7 md:gap-3">
              <Link
                href="/shop"
                className="btn-solid inline-flex items-center gap-2 rounded-full px-5 py-3 text-[13px] font-bold text-white shadow-[0_18px_34px_-16px_rgba(80,70,240,0.85)] transition hover:brightness-105 active:scale-[0.98] lg:px-6 lg:py-3.5 lg:text-sm"
              >
                Shop the edit
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/shop?category=deals"
                className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-5 py-3 text-[13px] font-bold text-ink transition hover:border-brand/30 hover:text-brand active:scale-[0.98] lg:px-6 lg:py-3.5 lg:text-sm"
              >
                Explore deals
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 md:mt-7">
              <div className="flex -space-x-2.5">
                {AVATARS.map((avatar) => (
                  <span
                    key={avatar}
                    className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-white shadow-sm"
                  >
                    <Image src={avatar} alt="" fill sizes="36px" className="object-cover" />
                  </span>
                ))}
                <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-ink text-[9px] font-extrabold text-white">
                  12k+
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1">
                  {[0, 1, 2, 3, 4].map((index) => (
                    <Star key={index} className="h-3.5 w-3.5 fill-[#f5b82e] text-[#f5b82e]" />
                  ))}
                  <span className="ml-1 text-xs font-extrabold text-ink">4.9</span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-muted">From 12,400+ verified shoppers</p>
              </div>
            </div>
          </div>

          {/* Product showcase — auto-rotating product loop */}
          <div className="relative mx-auto w-full max-w-[480px]">
            <div
              className="promo-gradient relative h-[338px] overflow-hidden rounded-[30px] p-5 shadow-[0_34px_60px_-30px_rgba(48,35,160,0.75)] md:h-[340px] lg:h-[368px] lg:rounded-[34px] lg:p-6 xl:h-[390px]"
              role="region"
              aria-label="Featured products"
              aria-roledescription="carousel"
            >
              <div className="pointer-events-none absolute -top-14 -right-12 h-52 w-52 rounded-full border border-white/20" />
              <div className="pointer-events-none absolute top-8 right-8 h-72 w-72 rounded-full border border-white/12" />
              <div className="pointer-events-none absolute -bottom-24 -left-14 h-64 w-64 rounded-full bg-white/10 blur-2xl" />

              <div className="absolute top-7 left-7 z-10">
                <span className="glass inline-flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-ink shadow-lg">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-mint text-emerald-700">
                    <Truck className="h-3.5 w-3.5" />
                  </span>
                  Express 1–2 day delivery
                </span>
              </div>

              <div className="absolute top-6 right-6 z-10">
                <span
                  key={featured.id}
                  className="glass animate-hero-swap inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-extrabold text-ink shadow-lg"
                >
                  <Star className="h-3.5 w-3.5 fill-[#f5b82e] text-[#f5b82e]" />
                  {featured.rating.toFixed(1)}
                  <span className="font-medium text-muted">({featured.reviewCount})</span>
                </span>
              </div>

              {/* Stacked product images: seamless crossfade, no blank frames */}
              <div className="absolute inset-0 z-0">
                {SHOWCASE.map((product, index) => {
                  const isActive = index === active;
                  return (
                    <div
                      key={product.id}
                      aria-hidden={!isActive}
                      className={cn(
                        "absolute inset-0 flex items-center justify-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        isActive ? "scale-100 opacity-100" : "scale-[0.94] opacity-0",
                      )}
                    >
                      <div className="relative h-[248px] w-[248px] -translate-y-[4%] rotate-[-5deg] overflow-hidden rounded-[46px] border-[6px] border-white/35 shadow-[0_30px_50px_-20px_rgba(15,10,80,0.75)] xl:h-[268px] xl:w-[268px]">
                        <Image
                          src={product.image}
                          alt={isActive ? product.name : ""}
                          fill
                          priority={index === 0}
                          sizes="270px"
                          className="object-cover"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Stacked product details: smooth crossfade between names, prices and badges */}
              <div className="glass absolute inset-x-5 bottom-5 z-10 grid overflow-hidden rounded-[22px] shadow-[0_20px_40px_-20px_rgba(15,10,80,0.6)]">
                {SHOWCASE.map((product, index) => {
                  const isActive = index === active;
                  const itemDiscount = product.compareAtPrice
                    ? Math.round((1 - product.price / product.compareAtPrice) * 100)
                    : 0;
                  return (
                    <Link
                      key={product.id}
                      href={`/product/${product.slug}`}
                      aria-hidden={!isActive}
                      tabIndex={isActive ? 0 : -1}
                      className={cn(
                        "col-start-1 row-start-1 flex items-center gap-3 p-3 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        isActive
                          ? "pointer-events-auto translate-y-0 opacity-100"
                          : "pointer-events-none translate-y-2 opacity-0",
                      )}
                    >
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-white/60">
                        <Image src={product.image} alt="" fill sizes="48px" className="object-cover" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="block text-[10px] font-bold tracking-[0.12em] text-brand uppercase">
                            {product.badge ?? "Featured"}
                          </span>
                          {itemDiscount > 0 ? (
                            <span className="rounded-full bg-lilac px-1.5 py-0.5 text-[8.5px] font-extrabold text-brand-deep">
                              −{itemDiscount}%
                            </span>
                          ) : null}
                        </span>
                        <span className="block truncate text-sm font-extrabold text-ink">{product.name}</span>
                        <span className="mt-0.5 flex items-center gap-2 text-xs">
                          <span className="font-extrabold text-ink">{money(product.price)}</span>
                          {product.compareAtPrice ? (
                            <span className="text-muted line-through">{money(product.compareAtPrice)}</span>
                          ) : null}
                        </span>
                      </span>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-transform duration-300">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="animate-floaty-slow absolute -right-3 -bottom-5 z-20 xl:-right-5">
              <span
                key={featured.id}
                className="animate-hero-swap block rounded-2xl bg-butter px-4 py-2.5 text-xs font-extrabold text-ink shadow-[0_16px_30px_-16px_rgba(0,0,0,0.45)]"
              >
                Yoka Club price{discount > 0 ? ` · save ${discount}%` : ""}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
