"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Eye, Heart, Plus, Star } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { cn, discountPercent, money, whole } from "@/lib/format";
import { useCurrency } from "@/lib/use-currency";
import type { Product, ProductBadge } from "@/lib/types";

const BADGE_STYLES: Record<ProductBadge, string> = {
  "Top pick": "bg-butter text-ink",
  New: "bg-lilac text-brand-deep",
  "Best seller": "bg-ink text-white",
  Deal: "bg-rose text-rose-600",
  "Almost gone": "bg-peach text-orange-700",
};

export function BadgePill({ badge, className }: { badge: ProductBadge; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-[0.02em] md:px-3 md:text-[11px]",
        BADGE_STYLES[badge],
        className,
      )}
    >
      {badge}
    </span>
  );
}

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  className?: string;
}

export default function ProductCard({ product, priority = false, className }: ProductCardProps) {
  useCurrency();
  const { addToCart, toggleFavorite, isFavorite, openQuickView, settings } = useStore();
  const favorite = isFavorite(product.id);
  const discount = discountPercent(product.price, product.compareAtPrice);
  const { quickView, wishlist, saleBadge } = settings.astra;
  const saleLabel = !discount ? "" : saleBadge === "text" ? "Sale" : saleBadge === "percent" ? `−${discount}%` : `Sale · −${discount}%`;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-[24px] border border-[#f0ede6] bg-white p-2.5 transition-colors duration-300 md:rounded-none md:border-0 md:bg-transparent md:p-0",
        className,
      )}
    >
      <div className="relative overflow-hidden rounded-[18px] bg-mist md:rounded-[26px]">
        <Link href={`/product/${product.slug}`} className="block" aria-label={product.name}>
          <div className="relative aspect-square w-full md:aspect-[1/1.03]">
            <Image
              src={product.image}
              alt={product.name}
              fill
              loading={priority ? "eager" : "lazy"}
              sizes="(max-width: 767px) 46vw, (max-width: 1200px) 30vw, 360px"
              className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
            />
          </div>
        </Link>

        {product.badge ? (
          <BadgePill badge={product.badge} className="absolute top-3 left-3 z-10 md:top-4 md:left-4" />
        ) : null}

        {wishlist ? (
          <button
            type="button"
            onClick={() => toggleFavorite(product.id)}
            aria-label={favorite ? `Remove ${product.name} from favourites` : `Save ${product.name} to favourites`}
            aria-pressed={favorite}
            className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-ink backdrop-blur transition-colors duration-200 hover:bg-[#f5f2ff] active:scale-95 md:top-4 md:right-4 md:h-10 md:w-10"
          >
            <Heart
              className={cn(
                "h-[18px] w-[18px] transition-colors duration-200",
                favorite ? "fill-rose-500 text-rose-500" : "text-ink",
              )}
              strokeWidth={2}
            />
          </button>
        ) : null}

        {quickView ? (
          <button
            type="button"
            onClick={() => openQuickView(product.id)}
            aria-label={`Quick view: ${product.name}`}
            className={cn(
              "absolute right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-ink backdrop-blur transition-colors duration-200 hover:bg-[#f5f2ff] hover:text-brand active:scale-95 md:right-4 md:h-10 md:w-10",
              wishlist ? "top-[54px] md:top-[62px]" : "top-3 md:top-4",
            )}
          >
            <Eye className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>
        ) : null}

        <span className="gradient-brand absolute bottom-3 left-3 inline-flex items-center rounded-[10px] px-2.5 py-1.5 text-[13px] leading-none font-extrabold text-white md:hidden">
          {money(product.price)}
        </span>

        <button
          type="button"
          onClick={() => addToCart(product.id)}
          className="absolute inset-x-4 bottom-4 z-10 hidden translate-y-2 items-center justify-center gap-2 rounded-[14px] border border-white/10 bg-ink/92 px-4 py-2.5 text-[12.5px] font-bold tracking-[-0.005em] text-white opacity-0 backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100 hover:bg-brand focus-visible:translate-y-0 focus-visible:opacity-100 md:flex"
        >
          <Plus className="h-3.5 w-3.5" />
          Quick add
        </button>
      </div>

      {/* Mobile details */}
      <div className="flex flex-1 flex-col px-1 pt-3 pb-1 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              "truncate text-[10.5px] font-bold",
              product.stock <= 9 ? "text-[#c26a2e]" : "text-[#c28a58]",
            )}
          >
            {product.stock} left in stock
          </p>
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-ink">
            <Star className="h-3.5 w-3.5 fill-[#f5c542] text-[#f5c542]" />
            {product.rating}
            <span className="font-medium text-muted">({product.reviewCount})</span>
          </span>
        </div>
        <Link
          href={`/product/${product.slug}`}
          className="mt-1 line-clamp-2 text-[13.5px] leading-snug font-bold tracking-[-0.01em] text-ink transition-colors duration-200 hover:text-brand"
        >
          {product.name}
        </Link>
      </div>

      {/* Desktop details */}
      <div className="mt-4 hidden md:block">
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 truncate text-[9.5px] font-extrabold tracking-[0.16em] text-muted uppercase">
            {product.category}
            <span className="mx-1.5 text-muted/40">/</span>
            {product.brand}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-ink-soft">
            <Star className="h-3.5 w-3.5 fill-[#f5c542] text-[#f5c542]" />
            {product.rating}
            <span className="font-medium text-muted">({product.reviewCount})</span>
          </span>
        </div>

        <Link
          href={`/product/${product.slug}`}
          className="mt-2 block truncate text-[16px] leading-snug font-bold tracking-[-0.02em] text-ink transition-colors duration-200 group-hover:text-brand"
        >
          {product.name}
        </Link>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-[17px] leading-none font-extrabold tracking-[-0.025em] text-ink">
              {whole(product.price)}
            </span>
            {product.compareAtPrice ? (
              <span className="text-[11.5px] font-medium text-muted line-through">
                {whole(product.compareAtPrice)}
              </span>
            ) : null}
            {discount ? (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-700">
                {saleLabel}
              </span>
            ) : null}
          </div>
          <Link
            href={`/product/${product.slug}`}
            aria-label={`View ${product.name}`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition-colors duration-300 group-hover:border-ink group-hover:bg-ink group-hover:text-white"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
