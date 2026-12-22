import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/format";

const EDITS = [
  {
    kicker: "Work beautifully",
    title: "The Desk Edit",
    copy: "Quiet keyboards, warm light and focused sound for deeper work days.",
    cta: "Shop tech",
    href: "/shop?category=tech",
    image: "/products/tactile-keyboard.jpg",
    bg: "from-[#e4ddff] via-[#ede8ff] to-[#f5f1ff]",
    kickerColor: "text-brand-deep",
  },
  {
    kicker: "Off-duty uniform",
    title: "Easy Layers",
    copy: "Heavyweight fleece, washed bombers and sneakers you'll live in.",
    cta: "Shop fashion",
    href: "/shop?category=fashion",
    image: "/products/nimbus-hoodie.jpg",
    bg: "from-[#ffe4d3] via-[#ffecdf] to-[#fff5ee]",
    kickerColor: "text-[#b4542a]",
  },
  {
    kicker: "Slow mornings",
    title: "Home & Ritual",
    copy: "Soft light, grounding scent and a chair you'll never want to leave.",
    cta: "Shop home",
    href: "/shop?category=home",
    image: "/products/form-chair.jpg",
    bg: "from-[#d9f2e6] via-[#e6f7ef] to-[#f1fbf6]",
    kickerColor: "text-emerald-700",
  },
];

export default function Collections() {
  return (
    <section className="px-4 pt-2 pb-4 md:px-6 xl:px-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <span className="eyebrow-pill">Shop by mood</span>
          <h2 className="mt-2 max-w-md text-[26px] leading-[1.05] font-extrabold tracking-[-0.035em] text-ink md:text-[32px]">
            Edits for every kind of day.
          </h2>
        </div>
        <Link
          href="/shop"
          className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2.5 text-xs font-bold text-ink transition hover:border-brand/30 hover:text-brand md:inline-flex"
        >
          Browse everything
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="no-scrollbar mt-5 flex snap-x gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:overflow-visible">
        {EDITS.map((edit) => (
          <Link
            key={edit.title}
            href={edit.href}
            className={cn(
              "group relative flex min-h-[262px] min-w-[82%] snap-start flex-col justify-between overflow-hidden rounded-[28px] border border-white/70 bg-gradient-to-br p-6 shadow-[0_20px_44px_-34px_rgba(30,20,90,0.45)] transition-colors duration-300 hover:border-brand/15 sm:min-w-[55%] md:min-h-[270px] md:min-w-0",
              edit.bg,
            )}
          >
            <div className="relative z-10 max-w-[62%]">
              <p className={cn("text-[10px] font-extrabold tracking-[0.16em] uppercase", edit.kickerColor)}>
                {edit.kicker}
              </p>
              <h3 className="mt-2 text-[26px] leading-[1.02] font-extrabold tracking-[-0.035em] text-ink">
                {edit.title}
              </h3>
              <p className="mt-2.5 text-xs leading-relaxed text-ink-soft/75">{edit.copy}</p>
            </div>

            <span className="relative z-10 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/85 px-4 py-2.5 text-xs font-extrabold text-ink shadow-sm backdrop-blur transition group-hover:bg-ink group-hover:text-white">
              {edit.cta}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>

            <span className="absolute -right-5 bottom-4 h-[58%] w-[44%] rotate-3 overflow-hidden rounded-[24px] border-4 border-white/75 shadow-[0_22px_36px_-20px_rgba(30,20,80,0.55)] transition duration-500 group-hover:-translate-y-1.5 group-hover:rotate-1">
              <Image src={edit.image} alt="" fill sizes="220px" className="object-cover" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
