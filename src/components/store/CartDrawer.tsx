"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { cn, money } from "@/lib/format";
import { getStateByCode } from "@/lib/nigeria";
import DeliveryLocationSelect from "@/components/store/DeliveryLocationSelect";
import { imageForColor } from "@/lib/products";

import { useCurrency } from "@/lib/use-currency";
export default function CartDrawer() {
  useCurrency();
  const {
    settings,
    cartOpen,
    closeCart,
    detailedCart,
    cartCount,
    subtotal,
    compareTotal,
    discount,
    tax,
    deliveryStandard,
    deliveryExpress,
    deliveryState,
    deliveryZone,
    setDeliveryState,
    total,
    promo,
    promoRate,
    removePromo,
    applyPromo,
    updateQty,
    removeLine,
  } = useStore();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");


  const savings = Math.max(0, compareTotal - subtotal);

  const handlePromo = (event: React.FormEvent) => {
    event.preventDefault();
    const result = applyPromo(code);
    if (result.ok) {
      setCode("");
      setError("");
    } else {
      setError(result.message);
    }
  };

  return (
    <div
      className={cn(
        "fixed inset-0 z-[170] flex justify-end",
        !cartOpen && "pointer-events-none",
      )}
      role="dialog"
      aria-modal={cartOpen}
      aria-label="Shopping bag"
      aria-hidden={!cartOpen}
      inert={!cartOpen}
    >
      <button
        type="button"
        tabIndex={cartOpen ? 0 : -1}
        className={cn(
          "absolute inset-0 cursor-default bg-ink/30 transition-opacity duration-[420ms] ease-[cubic-bezier(0.4,0,0.2,1)]",
          cartOpen ? "opacity-100" : "opacity-0",
        )}
        onClick={closeCart}
        aria-label="Close cart"
        style={{ transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)" }}
      />
      <aside
        data-lenis-prevent
        className={cn(
          "relative flex h-full w-full max-w-[440px] flex-col overflow-hidden bg-paper shadow-[-24px_0_60px_-34px_rgba(20,12,70,0.5)] will-change-transform transition-transform duration-[480ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
          cartOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-5">
          <div>
            <h2 className="text-lg font-extrabold tracking-[-0.02em] text-ink">
              Your bag <span className="text-muted">({cartCount})</span>
            </h2>
            <p className="mt-0.5 text-[11.5px] font-medium text-muted">
              {cartCount > 0 ? "Good taste. Here's what you picked." : "A fresh start — let's find something good."}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink shadow-sm transition-colors duration-200 hover:bg-lilac/50 hover:text-brand-deep"
            aria-label="Close cart"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        {detailedCart.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-lilac text-brand">
              <ShoppingBag className="h-8 w-8" />
            </span>
            <h3 className="mt-5 text-xl font-extrabold tracking-[-0.02em] text-ink">Your bag is feeling light</h3>
            <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-muted">
              Fill it with something you&apos;ll love — delivery is calculated by state at checkout.
            </p>
            <Link
              href="/shop"
              onClick={closeCart}
              className="btn-solid mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-white shadow-[0_16px_30px_-14px_rgba(70,60,230,0.85)]"
            >
              Start shopping
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={closeCart}
              className="mt-3 text-xs font-bold text-muted transition hover:text-ink"
            >
              Keep browsing
            </button>
          </div>
        ) : (
          <>
            {/* Zone delivery pricing */}
            <div className="border-b border-line bg-white px-5 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-bold text-ink">
                <span className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-brand" />
                  Delivery · {deliveryZone.name} zone
                </span>
                <span className="text-[10.5px] font-extrabold text-brand-deep">
                  Standard {money(deliveryStandard)} · Express {money(deliveryExpress)}
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {detailedCart.map((line) => (
                <div
                  key={line.id}
                  className="flex gap-3.5 rounded-[22px] border border-white bg-white p-3 shadow-[0_14px_34px_-28px_rgba(30,20,90,0.5)]"
                >
                  <Link
                    href={`/product/${line.product.slug}`}
                    onClick={closeCart}
                    className="relative h-[88px] w-[84px] shrink-0 overflow-hidden rounded-2xl bg-mist"
                  >
                    <Image
                      src={imageForColor(line.product, line.color)}
                      alt={line.product.name}
                      fill
                      sizes="88px"
                      className="object-cover"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/product/${line.product.slug}`}
                          onClick={closeCart}
                          className="line-clamp-1 text-[13.5px] font-extrabold text-ink transition hover:text-brand"
                        >
                          {line.product.name}
                        </Link>
                        <p className="mt-0.5 truncate text-[10.5px] font-semibold text-muted">
                          {[line.color, line.size].filter(Boolean).join(" · ") || line.product.category}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLine(line.id)}
                        className="rounded-full p-1.5 text-muted transition-colors duration-200 hover:bg-rose/70 hover:text-rose-500"
                        aria-label={`Remove ${line.product.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-auto flex items-end justify-between gap-2 pt-2">
                      <div className="flex items-center gap-1 rounded-full border border-line bg-paper p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQty(line.id, line.quantity - 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-lilac/50 hover:text-brand-deep"
                          aria-label={`Decrease quantity of ${line.product.name}`}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-extrabold text-ink">{line.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(line.id, line.quantity + 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-lilac/50 hover:text-brand-deep disabled:opacity-40"
                          aria-label={`Increase quantity of ${line.product.name}`}
                          disabled={line.quantity >= Math.max(1, line.product.stock)}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-extrabold text-ink">{money(line.product.price * line.quantity)}</p>
                        {line.product.compareAtPrice ? (
                          <p className="text-[10.5px] font-medium text-muted line-through">
                            {money(line.product.compareAtPrice * line.quantity)}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-line bg-white px-5 pt-4 pb-5">
              {settings.woo.coupons ? (
                <>
                  {promo ? (
                    <div className="mb-4 flex items-center justify-between rounded-2xl border border border-brand/15 bg-lilac/60 px-3.5 py-2.5">
                      <span className="inline-flex items-center gap-2 text-xs font-extrabold text-brand-deep">
                        <Tag className="h-3.5 w-3.5" />
                        {promo} applied · {Math.round(promoRate * 100)}% off
                      </span>
                      <button
                        type="button"
                        onClick={removePromo}
                        className="rounded-full p-1 text-brand-deep/70 transition hover:bg-white hover:text-brand-deep"
                        aria-label="Remove promo code"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handlePromo} className="mb-4">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Tag className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                          <input
                            value={code}
                            onChange={(event) => {
                              setCode(event.target.value);
                              if (error) setError("");
                            }}
                            placeholder="Promo code"
                            aria-label="Promo code"
                            className="field !py-2.5 !pl-9 text-xs font-semibold uppercase placeholder:normal-case"
                          />
                        </div>
                        <button
                          type="submit"
                          className="shrink-0 rounded-2xl border border-ink/10 bg-paper px-4 text-xs font-bold text-ink transition-colors duration-200 hover:border-brand/25 hover:bg-lilac/50 hover:text-brand-deep"
                        >
                          Apply
                        </button>
                      </div>
                      {error ? (
                        <p className="mt-1.5 text-[11px] font-semibold text-rose-500">{error}</p>
                      ) : (
                        <p className="mt-1.5 text-[10.5px] font-medium text-muted">
                          New here? Try <span className="font-bold text-ink-soft">WELCOME15</span> or{" "}
                          <span className="font-bold text-ink-soft">YOKA10</span>.
                        </p>
                      )}
                    </form>
                  )}
    
                </>
              ) : null}

              <div className="mb-4">
                <div className="mb-1.5 flex items-center justify-between text-[10px] font-extrabold tracking-[0.12em] text-muted uppercase">
                  <span>Delivery location</span>
                  <span className="tracking-normal text-brand-deep normal-case">Nigeria · INEC zones</span>
                </div>
                <DeliveryLocationSelect
                  id="drawer-delivery-state"
                  value={deliveryState}
                  onChange={setDeliveryState}
                  compact
                  align="right"
                />
              </div>

              <div className="space-y-2 text-[13px]">
                <div className="flex items-center justify-between text-ink-soft">
                  <span>Subtotal</span>
                  <span className="font-bold text-ink">{money(subtotal)}</span>
                </div>
                {savings > 0 ? (
                  <div className="flex items-center justify-between text-brand-deep">
                    <span>You save</span>
                    <span className="font-bold">−{money(savings)}</span>
                  </div>
                ) : null}
                {discount > 0 ? (
                  <div className="flex items-center justify-between text-brand-deep">
                    <span>Promo ({promo})</span>
                    <span className="font-bold">−{money(discount)}</span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between text-ink-soft">
                  <span>Estimated tax (8%)</span>
                  <span className="font-bold text-ink">{money(tax)}</span>
                </div>
                <div className="flex items-center justify-between text-ink-soft">
                  <span>Delivery · {getStateByCode(deliveryState).name}</span>
                  <span className="font-bold text-ink">
                    {deliveryStandard === 0 ? "Free" : money(deliveryStandard)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between border-t border-dashed border-line pt-3">
                  <span className="text-sm font-extrabold text-ink">Total</span>
                  <span className="text-[21px] leading-none font-extrabold tracking-[-0.02em] text-ink">
                    {money(total)}
                  </span>
                </div>
              </div>

              <Link
                href="/checkout"
                onClick={closeCart}
                className="btn-solid mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold text-white shadow-[0_8px_20px_-14px_rgba(50,35,130,0.55)] transition-all duration-300 ease-out hover:brightness-110"
              >
                Checkout securely
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/cart"
                onClick={closeCart}
                className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-white py-3 text-xs font-extrabold text-ink-soft transition-colors duration-200 ease-out hover:border-brand/25 hover:bg-lilac/40 hover:text-brand-deep"
              >
                View cart page
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <div className="mt-3 flex items-center justify-center gap-4 text-[10.5px] font-semibold text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand" /> Secure checkout
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-brand" /> 30-day returns
                </span>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
