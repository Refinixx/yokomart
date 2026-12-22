import Image from "next/image";
import { BarChart3, Check, Package, ShieldCheck, Sparkles, Store, TrendingUp } from "lucide-react";

interface AuthShowcaseProps {
  badge: string;
  title: string;
  accentWord: string;
  copy: string;
  note?: string;
}

/** Theme-adaptive showcase panel shared by the auth screens and the store creation flow. */
export default function AuthShowcase({ badge, title, accentWord, copy, note }: AuthShowcaseProps) {
  return (
    <aside
      className="relative hidden overflow-hidden rounded-[30px] p-8 text-white lg:flex lg:flex-col xl:p-10"
      style={{
        background:
          "linear-gradient(158deg, var(--brand-grad-2, #119373) 0%, var(--ui-brand, #0e7a5f) 46%, var(--ui-brand-deep, #0a5845) 100%)",
      }}
    >
      <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-white/15 blur-3xl" />
      <div className="pointer-events-none absolute top-16 -left-20 h-48 w-48 rounded-full bg-[var(--ui-accent-light)] opacity-20 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 -bottom-24 h-72 w-72 rounded-full border border-white/12" />
      <div className="pointer-events-none absolute top-24 right-10 h-16 w-16 rounded-full border border-white/15" />

      <span className="relative inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[9px] font-extrabold tracking-[0.16em] text-white/90 uppercase backdrop-blur">
        <Sparkles className="h-3 w-3 text-[var(--ui-accent-light)]" /> {badge}
      </span>
      <h2 className="relative mt-6 max-w-[440px] text-[31px] leading-[1.04] font-extrabold tracking-[-0.045em] md:text-[36px] xl:text-[40px]">
        <span className="block">{title}</span>
        <span className="mt-1 block font-serif text-[1.08em] leading-[0.98] font-normal tracking-[-0.02em] text-[var(--ui-accent-light)] italic">
          {accentWord}
        </span>
      </h2>
      <p className="relative mt-4 max-w-[390px] text-[12.5px] leading-relaxed text-white/75">{copy}</p>

      {/* Product + dashboard illustration */}
      <div className="relative mt-10 flex min-h-[265px] flex-1 items-center justify-center">
        <div className="relative w-[86%] max-w-[340px] translate-y-2">
          <div className="rounded-[24px] border border-white/60 bg-white/95 p-4 text-ink shadow-[0_32px_60px_-32px_rgba(4,40,28,0.7)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="gradient-brand flex h-8 w-8 items-center justify-center rounded-xl text-white">
                  <Store className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[10px] leading-tight font-extrabold">YokaMart dashboard</p>
                  <p className="text-[8px] font-semibold text-muted">Store performance</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[8px] font-extrabold text-emerald-700">
                <span className="h-1 w-1 rounded-full bg-emerald-500" /> Live
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-line/70 bg-paper/60 p-2.5">
                <p className="text-[7.5px] font-extrabold tracking-[0.1em] text-muted uppercase">Revenue</p>
                <p className="mt-1 text-[16px] leading-none font-extrabold tracking-[-0.03em]">$59,310</p>
                <p className="mt-1 inline-flex items-center gap-0.5 text-[8px] font-extrabold text-emerald-600">
                  <TrendingUp className="h-2.5 w-2.5" /> +12.8%
                </p>
              </div>
              <div className="rounded-2xl border border-line/70 bg-paper/60 p-2.5">
                <p className="text-[7.5px] font-extrabold tracking-[0.1em] text-muted uppercase">Orders</p>
                <p className="mt-1 text-[16px] leading-none font-extrabold tracking-[-0.03em]">1,284</p>
                <p className="mt-1 inline-flex items-center gap-0.5 text-[8px] font-extrabold text-emerald-600">
                  <BarChart3 className="h-2.5 w-2.5" /> +8.2%
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-2xl border border-line/70 bg-white px-3 pt-2.5 pb-2">
              <div className="flex h-[52px] items-end gap-1.5" aria-hidden="true">
                {[34, 48, 40, 62, 54, 78, 68, 92, 76, 100].map((height, index) => (
                  <span
                    key={index}
                    className="gradient-brand flex-1 rounded-t-[5px] opacity-80 transition-opacity"
                    style={{ height: `${height}%`, opacity: 0.35 + index * 0.06 }}
                  />
                ))}
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-line/70 bg-paper/60 px-2.5 py-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-lilac text-brand-deep">
                <Package className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[9px] font-extrabold">New order #YM-48213</p>
                <p className="text-[8px] font-semibold text-muted">Ava Thompson &middot; $317.00 &middot; Express</p>
              </div>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                <Check className="h-2.5 w-2.5" strokeWidth={3.6} />
              </span>
            </div>
          </div>

          {/* Floating product card */}
          <div className="animate-step-in absolute -top-10 -right-3 w-[126px] rotate-3 rounded-[20px] border border-white/70 bg-white p-2 text-ink shadow-[0_24px_44px_-24px_rgba(4,40,28,0.65)]">
            <span className="relative block aspect-square overflow-hidden rounded-[14px] bg-mist">
              <Image src="/products/pulse-headphones.jpg" alt="" fill sizes="120px" className="object-cover" />
            </span>
            <p className="mt-1.5 truncate text-[9px] font-extrabold">Pulse Headphones</p>
            <div className="mt-0.5 flex items-center justify-between gap-1">
              <span className="text-[8.5px] font-extrabold text-brand">$229.00</span>
              <span className="rounded-full bg-mint px-1.5 py-0.5 text-[7px] font-extrabold text-emerald-700">Best seller</span>
            </div>
          </div>

          {/* Floating stats card */}
          <div className="absolute -bottom-5 -left-4 flex items-center gap-2 rounded-2xl border border-white/70 bg-white px-2.5 py-2 text-ink shadow-[0_22px_40px_-22px_rgba(4,40,28,0.65)]">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-mint text-emerald-700">
              <TrendingUp className="h-3.5 w-3.5" />
            </span>
            <span>
              <span className="block text-[9px] leading-tight font-extrabold">Store profit +24%</span>
              <span className="block text-[7.5px] font-semibold text-muted">This month</span>
            </span>
          </div>
        </div>
      </div>

      {note ? (
        <p className="relative mt-8 flex items-start gap-2 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-[10px] leading-relaxed font-semibold text-white/75 backdrop-blur">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-light)]" />
          {note}
        </p>
      ) : null}
    </aside>
  );
}
