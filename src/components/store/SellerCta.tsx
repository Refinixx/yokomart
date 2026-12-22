"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

/** Compact storefront band that invites shoppers to open their own Yoka Store. */
export default function SellerCta() {
  return (
    <section className="px-4 pb-12 md:px-6 xl:px-8" aria-label="Create your own store">
      <div className="relative overflow-hidden rounded-[34px] border border-white/10 bg-[var(--ui-night)] px-6 py-8 text-white md:px-10 md:py-9">
        <div className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-[var(--ui-accent)] opacity-20 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 -bottom-20 h-56 w-56 rounded-full border border-white/10" />

        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <span className="eyebrow-pill eyebrow-pill-light">Sell on YokaMart</span>
            <h2 className="mt-3 max-w-2xl text-[26px] leading-[1.05] font-extrabold tracking-[-0.04em] md:text-[34px]">
              Have something to sell?{" "}
              <span className="font-serif font-normal text-[var(--ui-accent-light)] italic">Create my store.</span>
            </h2>
            <p className="mt-2.5 max-w-lg text-[13px] leading-relaxed text-white/70">
              Open your own Yoka Store in six prefilled steps.
            </p>
          </div>
          <Link
            href="/signup?role=owner"
            className="btn-solid inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full px-6 py-3 text-[12.5px] font-extrabold text-white transition hover:brightness-105 active:scale-[0.98] md:self-auto"
          >
            <Sparkles className="h-4 w-4" />
            Create my store
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
