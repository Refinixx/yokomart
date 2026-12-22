"use client";

/* eslint-disable react-hooks/set-state-in-effect -- hydration guard for locally added products */

import Link from "next/link";
import { useEffect, useState } from "react";
import ProductDetail from "@/components/store/ProductDetail";
import { useCatalog } from "@/lib/store-catalog";
import type { Product } from "@/lib/types";

export default function ProductRoute({
  slug,
  initialProduct,
  initialRelated,
}: {
  slug: string;
  initialProduct: Product | null;
  initialRelated: Product[];
}) {
  const { products, productMap } = useCatalog();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const live =
    products.find((item) => item.slug === slug) ??
    (initialProduct ? productMap[initialProduct.id] : undefined) ??
    initialProduct ??
    null;

  if (!live) {
    if (!mounted) {
      return (
        <div className="px-4 py-24 text-center md:px-6 xl:px-8">
          <p className="text-sm font-semibold text-muted">Loading product…</p>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center px-4 py-24 text-center md:px-6 xl:px-8">
        <span className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-lilac text-brand-deep">
          <span className="text-2xl font-extrabold">?</span>
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.03em] text-ink">Product not found</h1>
        <p className="mt-1.5 max-w-sm text-sm text-muted">This product may have been moved or removed from your catalog.</p>
        <Link href="/shop" className="btn-solid mt-5 rounded-full px-6 py-3 text-sm font-bold text-white">
          Browse the shop
        </Link>
      </div>
    );
  }

  const same = products.filter((item) => item.slug !== live.slug && item.category === live.category);
  const others = products
    .filter((item) => item.slug !== live.slug && item.category !== live.category)
    .sort((a, b) => b.rating - a.rating);
  const related = [...same, ...others].slice(0, 4);

  return <ProductDetail key={live.id} product={live} related={related.length > 0 ? related : initialRelated} />;
}
