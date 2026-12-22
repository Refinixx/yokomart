"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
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
import { money } from "@/lib/format";
import { getStateByCode } from "@/lib/nigeria";
import DeliveryLocationSelect from "@/components/store/DeliveryLocationSelect";
import { imageForColor } from "@/lib/products";

import { useCurrency } from "@/lib/use-currency";
export default function CartPageView() {
  useCurrency();
  const {
    settings,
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
    applyPromo,
    removePromo,
    updateQty,
    removeLine,
  } = useStore();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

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

  const savings = Math.max(0, compareTotal - subtotal);

  if (detailedCart.length === 0) {
    return (
      <div className="px-4 pt-6 pb-14 md:px-6 md:pt-10 xl:px-8">
        <div className="mx-auto flex max-w-xl flex-col items-center rounded-[32px] border border-dashed border-brand/25 bg-white px-6 py-14 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-lilac text-brand">
            <ShoppingBag className="h-8 w-8" />
          </span>
          <h1 className="mt-5 text-[28px] font-extrabold tracking-[-0.03em] text-ink">Your bag is empty</h1>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Good things await. Delivery is calculated by state at checkout.
          </p>
          <Link
            href="/shop"
            className="btn-solid mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-white shadow-[0_16px_30px_-14px_rgba(70,60,230,0.85)]"
          >
            Start shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-5 pb-12 md:px-6 md:pt-7 xl:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow-pill">Your bag</span>
          <h1 className="mt-2 text-[30px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[38px]">
            {cartCount} {cartCount === 1 ? "thing" : "things"}{" "}
            <span className="font-serif font-normal text-brand italic">worth keeping.</span>
          </h1>
        </div>
        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2.5 text-xs font-bold text-ink transition hover:border-brand/30 hover:text-brand"
        >
          Continue shopping
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[24px] bg-lilac/60 px-4 py-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-ink">
              <Truck className="h-4 w-4 text-brand" />
              <span>Delivery · {deliveryZone.name} zone ({getStateByCode(deliveryState).name})</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-extrabold text-brand-deep">
              <span>Standard {money(deliveryStandard)}</span>
              <span className="h-1 w-1 rounded-full bg-brand/40" />
              <span>Express {money(deliveryExpress)}</span>
            </div>
          </div>

          {detailedCart.map((line) => (
            <div
              key={line.id}
              className="flex flex-col gap-4 rounded-[24px] border border-line bg-white p-3.5 sm:flex-row sm:items-center sm:p-4"
            >
              <Link
                href={`/product/${line.product.slug}`}
                className="relative aspect-square w-full shrink-0 overflow-hidden rounded-[20px] bg-mist sm:h-[104px] sm:w-[104px]"
              >
                <Image
                  src={imageForColor(line.product, line.color)}
                  alt={line.product.name}
                  fill
                  sizes="(max-width: 640px) 100vw, 104px"
                  className="object-cover"
                />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-extrabold tracking-[0.12em] text-muted uppercase">
                      {line.product.brand} · {line.product.category}
                    </p>
                    <Link
                      href={`/product/${line.product.slug}`}
                      className="mt-1 block text-[15px] font-extrabold text-ink transition hover:text-brand"
                    >
                      {line.product.name}
                    </Link>
                    <p className="mt-1 text-[11.5px] font-semibold text-muted">
                      {[line.color, line.size].filter(Boolean).join(" · ") || "Default option"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLine(line.id)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-rose hover:text-rose-500"
                    aria-label={`Remove ${line.product.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1 rounded-full border border-line bg-paper p-1">
                    <button
                      type="button"
                      onClick={() => updateQty(line.id, line.quantity - 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-ink transition hover:bg-white"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-extrabold text-ink">{line.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(line.id, line.quantity + 1)}
                      disabled={line.quantity >= Math.max(1, line.product.stock)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-ink transition hover:bg-white disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-extrabold text-ink">
                      {money(line.product.price * line.quantity)}
                    </p>
                    {line.product.compareAtPrice ? (
                      <p className="text-[11px] font-medium text-muted line-through">
                        {money(line.product.compareAtPrice * line.quantity)}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="rounded-[28px] border border-line bg-white p-5 shadow-[0_22px_50px_-42px_rgba(30,20,90,0.45)] lg:sticky lg:top-[100px]">
          <h2 className="text-[15px] font-extrabold tracking-[-0.01em] text-ink">Order summary</h2>

          <div className="mt-4">
            <DeliveryLocationSelect
              id="cart-delivery-state"
              label="Delivery location — Nigeria"
              value={deliveryState}
              onChange={setDeliveryState}
            />
            <p className="mt-1.5 text-[10.5px] leading-relaxed font-medium text-muted">
              {getStateByCode(deliveryState).name} · {deliveryZone.name} zone ({deliveryZone.short}) — standard{" "}
              {money(deliveryStandard)} · express {money(deliveryExpress)}.
            </p>
          </div>

          {settings.woo.coupons ? (
              <div className="mt-4">
                {promo ? (
                  <div className="flex items-center justify-between rounded-2xl border border-brand/15 bg-lilac/60 px-3.5 py-2.5">
                    <span className="inline-flex items-center gap-2 text-[11.5px] font-extrabold text-brand-deep">
                      <Tag className="h-3.5 w-3.5" />
                      {promo} · {Math.round(promoRate * 100)}% off
                    </span>
                    <button
                      type="button"
                      onClick={removePromo}
                      className="rounded-full p-1 text-brand-deep/70 transition hover:bg-white"
                      aria-label="Remove promo code"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePromo}>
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
                        className="shrink-0 rounded-2xl border border-ink/10 bg-paper px-4 text-xs font-bold text-ink transition hover:border-brand/30 hover:text-brand"
                      >
                        Apply
                      </button>
                    </div>
                    {error ? (
                      <p className="mt-1.5 text-[11px] font-semibold text-rose-500">{error}</p>
                    ) : (
                      <p className="mt-1.5 text-[10.5px] font-medium text-muted">
                        Try <span className="font-bold text-ink-soft">WELCOME15</span> or{" "}
                        <span className="font-bold text-ink-soft">YOKA10</span>.
                      </p>
                    )}
                  </form>
                )}
              </div>
    
          ) : null}

          <div className="mt-4 space-y-2 border-t border-line pt-4 text-[13px]">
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
              <span className="font-bold text-ink">{deliveryStandard === 0 ? "Free" : money(deliveryStandard)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between border-t border-dashed border-line pt-3">
              <span className="text-sm font-extrabold text-ink">Total</span>
              <span className="text-[22px] leading-none font-extrabold tracking-[-0.02em] text-ink">
                {money(total)}
              </span>
            </div>
          </div>

          <Link
            href="/checkout"
            className="btn-solid mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold text-white shadow-[0_18px_34px_-16px_rgba(70,60,230,0.9)] transition hover:brightness-105 active:scale-[0.99]"
          >
            Proceed to checkout
            <ArrowRight className="h-4 w-4" />
          </Link>
          <div className="mt-3 flex items-center justify-center gap-4 text-[10.5px] font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-brand" /> Secure checkout
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-brand" /> Free returns
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
