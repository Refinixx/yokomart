"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ShoppingBag } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { money } from "@/lib/format";
import { useCurrency } from "@/lib/use-currency";
import { imageForColor } from "@/lib/products";

export default function FloatingCart() {
  useCurrency();
  const pathname = usePathname();
  const { cartCount, detailedCart, subtotal, total, cartOpen, openCart } = useStore();

  if (
    cartCount === 0 ||
    cartOpen ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/cart")
  ) {
    return null;
  }

  const previewItems = detailedCart.slice(0, 2);
  const remainingLines = detailedCart.length - previewItems.length;

  return (
    <div className="group fixed right-6 bottom-6 z-[110] hidden md:block xl:right-8 xl:bottom-8">
      {/* Hover / focus preview card */}
      <div className="pointer-events-none absolute right-0 bottom-full w-[316px] translate-y-2 pb-3 opacity-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100">
        <div className="rounded-[24px] border border-line bg-white p-3.5 shadow-[0_30px_64px_-30px_rgba(25,18,72,0.45)]">
          <div className="flex items-center justify-between px-1 pb-2">
            <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">In your bag</p>
            <span className="rounded-full bg-lilac px-2 py-0.5 text-[10px] font-extrabold text-brand-deep">
              {cartCount} {cartCount === 1 ? "item" : "items"}
            </span>
          </div>

          <div className="space-y-1.5">
            {previewItems.map((line) => (
              <div key={line.id} className="flex items-center gap-2.5 rounded-2xl bg-paper p-2">
                <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-white">
                  <Image src={imageForColor(line.product, line.color)} alt="" fill sizes="40px" className="object-cover" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11.5px] font-extrabold text-ink">{line.product.name}</span>
                  <span className="block truncate text-[10px] font-semibold text-muted">
                    {[line.color, line.size].filter(Boolean).join(" · ") || line.product.category} · Qty {line.quantity}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] font-extrabold text-ink">
                  {money(line.product.price * line.quantity)}
                </span>
              </div>
            ))}
            {remainingLines > 0 ? (
              <p className="px-2 pt-0.5 text-[10px] font-semibold text-muted">
                + {remainingLines} more {remainingLines === 1 ? "line" : "lines"} in your bag
              </p>
            ) : null}
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-dashed border-line px-1 pt-2.5 text-xs">
            <span className="font-semibold text-muted">Subtotal</span>
            <span className="font-extrabold text-ink">{money(subtotal)}</span>
          </div>

          <button
            type="button"
            onClick={openCart}
            className="btn-solid mt-2.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-extrabold text-white"
          >
            Open bag
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={openCart}
        aria-label={`Open bag, ${cartCount} ${cartCount === 1 ? "item" : "items"}, ${money(total)}`}
        className="animate-hero-swap relative flex items-center gap-3 rounded-full border border-white/15 bg-[var(--ui-night)] py-2 pr-3 pl-2 text-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[var(--ui-night-soft)] active:scale-[0.98]"
      >
        <span className="relative flex h-11 w-11 items-center justify-center rounded-full gradient-brand text-white">
          <ShoppingBag className="h-[18px] w-[18px]" />
          <span
            key={cartCount}
            className="animate-hero-swap absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-butter px-1 text-[10px] font-extrabold text-ink ring-2 ring-white"
          >
            {cartCount}
          </span>
        </span>
        <span className="text-left leading-tight">
          <span className="block text-[9px] font-extrabold tracking-[0.14em] text-white/55 uppercase">Your bag</span>
          <span className="block text-[13px] font-extrabold">{money(total)}</span>
        </span>
        <span className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition-transform duration-300 group-hover:rotate-45">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </button>
    </div>
  );
}
