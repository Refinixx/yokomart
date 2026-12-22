"use client";

import Link from "next/link";
import { ArrowRight, Heart, ShoppingBag, Sparkles } from "lucide-react";
import ProductCard from "@/components/store/ProductCard";
import { useStore } from "@/components/providers/StoreProvider";
import { useCatalog } from "@/lib/store-catalog";

export default function FavoritesView() {
  const { favorites, hydrated, addToCart, pushToast } = useStore();
  const { products, productMap } = useCatalog();
  const saved = favorites.map((id) => productMap[id]).filter(Boolean);
  const suggestions = [...products].sort((a, b) => b.rating - a.rating).slice(0, 4);

  const addAll = () => {
    if (saved.length === 0) return;
    const count = saved.length;
    saved.forEach((product) => addToCart(product.id));
    pushToast(`${count} ${count === 1 ? "item" : "items"} added to your bag`, "Everything you saved is ready for checkout.", "success");
  };

  return (
    <div className="px-4 pt-5 pb-10 md:px-6 md:pt-7 xl:px-8">
      <section className="gradient-brand-soft relative overflow-hidden rounded-[30px] border border-white/80 p-6 md:p-8">
        <div className="absolute -top-14 -right-10 h-44 w-44 rounded-full border border-brand/10" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-xl">
            <span className="eyebrow-pill">Saved for later</span>
            <h1 className="mt-3 text-[32px] leading-[1.02] font-extrabold tracking-[-0.04em] text-ink md:text-[42px]">
              Your favourites,{" "}
              <span className="font-serif font-normal text-brand italic">all in one place.</span>
            </h1>
            <p className="mt-3 max-w-md text-[13px] leading-relaxed text-ink-soft md:text-sm">
              Tap the heart on anything you love and it will wait for you here — across your phone and desktop.
            </p>
          </div>
          {saved.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full border border-white bg-white/75 px-3.5 py-2 text-xs font-bold text-ink shadow-sm">
                {saved.length} saved
              </span>
              <button
                type="button"
                onClick={addAll}
                className="btn-solid inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-extrabold text-white shadow-[0_16px_30px_-14px_rgba(70,60,230,0.85)] transition hover:brightness-105 active:scale-[0.98]"
              >
                <ShoppingBag className="h-4 w-4" />
                Add all to bag
              </button>
            </div>
          ) : null}
        </div>
      </section>

      {!hydrated ? (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-[320px] animate-pulse rounded-[24px] bg-white md:h-[380px]" />
          ))}
        </div>
      ) : saved.length > 0 ? (
        <section className="mt-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 lg:gap-5">
            {saved.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : (
        <>
          <section className="mt-6 flex flex-col items-center rounded-[30px] border border-dashed border-brand/25 bg-white px-6 py-12 text-center">
            <span className="relative flex h-20 w-20 items-center justify-center rounded-[26px] bg-lilac text-brand">
              <Heart className="h-8 w-8" />
              <span className="absolute -top-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-butter text-ink">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
            </span>
            <h2 className="mt-4 text-xl font-extrabold tracking-[-0.02em] text-ink">Nothing saved — yet</h2>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
              Tap the heart on any product and it will land here. Start with one of the community&apos;s
              best-loved pieces below.
            </p>
            <Link
              href="/shop"
              className="btn-solid mt-5 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-white shadow-[0_16px_30px_-14px_rgba(70,60,230,0.85)]"
            >
              Browse everything
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>

          <section className="mt-9">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="eyebrow-pill">Shopper favourites</span>
                <h2 className="mt-2 text-[24px] leading-[1.05] font-extrabold tracking-[-0.035em] text-ink md:text-[30px]">
                  A good place to start
                </h2>
              </div>
              <Link href="/shop" className="text-xs font-bold text-brand transition hover:text-brand-deep">
                View all
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 lg:gap-5">
              {suggestions.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
