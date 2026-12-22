import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Sparkles, Star } from "lucide-react";
import Catalog from "@/components/store/Catalog";
import { CATEGORY_TABS, categoryLabel } from "@/lib/products";

export const metadata: Metadata = {
  title: "Shop all",
  description:
    "Browse every YokaMart essential — filter by category, brand, price, rating and delivery.",
};

const DESCRIPTIONS: Record<string, string> = {
  all: "Every YokaMart essential in one considered edit — filter by price, brand, rating and delivery to find your next favourite.",
  new: "Just landed. The freshest tech, layers and home pieces, ready to ship before the weekend.",
  deals: "The good stuff, for a little less. Limited-time prices on community favourites while stock lasts.",
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const requested = params.category ?? "all";
  const valid = CATEGORY_TABS.some((tab) => tab.id === requested);
  const initialCategory = valid ? requested : "all";
  const label = categoryLabel(initialCategory);
  const title =
    initialCategory === "all" ? (
      <>
        Everything good,
        <br />
        <span className="font-serif font-normal text-brand italic">
          in one place.
        </span>
      </>
    ) : (
      <>
        {label},{" "}
        <span className="font-serif font-normal text-brand italic">
          thoughtfully picked.
        </span>
      </>
    );

  return (
    <>
      <section className="px-4 pt-5 md:px-6 md:pt-7 xl:px-8">
        <div className="gradient-brand-soft relative overflow-hidden rounded-[28px] border border-white/80 px-5 py-6 md:rounded-[32px] md:px-8 md:py-8">
          <div className="absolute -top-16 -right-12 h-48 w-48 rounded-full border border-brand/10" />
          <div className="absolute top-8 right-24 hidden h-24 w-24 rounded-full bg-white/40 blur-xl md:block" />
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div>
              <nav className="flex items-center gap-1.5 text-[11px] font-bold text-muted" aria-label="Breadcrumb">
                <Link href="/" className="transition hover:text-brand">
                  Home
                </Link>
                <ChevronRight className="h-3 w-3" />
                <span className="text-ink">{initialCategory === "all" ? "Shop" : label}</span>
              </nav>
              <span className="eyebrow-pill mt-4">
                {initialCategory === "all" ? "The full collection" : `Shop ${label}`}
              </span>
              <h1 className="mt-3 text-[32px] leading-[1.02] font-extrabold tracking-[-0.045em] text-ink md:text-[42px]">
                {title}
              </h1>
              <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-ink-soft md:text-sm">
                {DESCRIPTIONS[initialCategory] ??
                  `Hand-picked ${label.toLowerCase()} favourites — tested by our team, loved by thousands of shoppers.`}
              </p>
            </div>
            <div className="flex items-center gap-4 rounded-2xl border border-white bg-white/70 px-4 py-3 shadow-sm backdrop-blur">
              <div className="flex items-center gap-1">
                {[0, 1, 2, 3, 4].map((index) => (
                  <Star key={index} className="h-3.5 w-3.5 fill-[#f5b82e] text-[#f5b82e]" />
                ))}
              </div>
              <div>
                <p className="text-xs font-extrabold text-ink">4.9 average rating</p>
                <p className="text-[10.5px] font-medium text-muted">From 12,400+ verified shoppers</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Catalog
        key={initialCategory}
        initialCategory={initialCategory}
        heading={initialCategory === "all" ? "All products" : label}
        eyebrow={initialCategory === "all" ? "Browse the store" : "Filtered for you"}
        description="Mix and match filters to narrow things down — your results update instantly."
        showPromo={initialCategory === "all"}
      />
    </>
  );
}
