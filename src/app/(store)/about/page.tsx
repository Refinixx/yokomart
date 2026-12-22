import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Globe,
  Heart,
  Package,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Users,
} from "lucide-react";
import { cn } from "@/lib/format";

export const metadata: Metadata = {
  title: "About us",
  description:
    "YokaMart is a modern marketplace that makes shopping easier — helping vendors without a store sell through our platform, and giving vendors the tools to open and manage their own Yoka Store.",
};

const STATS = [
  { value: "12k+", label: "Happy shoppers", icon: Users, tone: "bg-lilac text-brand-deep" },
  { value: "4.9/5", label: "Average rating", icon: Star, tone: "bg-peach text-orange-600" },
  { value: "36 + FCT", label: "States covered", icon: Globe, tone: "bg-sky text-blue-700" },
  { value: "30 days", label: "Easy returns", icon: Package, tone: "bg-mint text-emerald-700" },
];

const VALUES = [
  {
    icon: Sparkles,
    tone: "bg-lilac text-brand-deep",
    title: "Shopping made simpler",
    copy: "One modern marketplace for considered tech, audio, fashion and home essentials — clear prices, easy checkout and delivery you can track.",
  },
  {
    icon: Store,
    tone: "bg-sky text-blue-700",
    title: "A launchpad for every vendor",
    copy: "No store of your own yet? Upload your products to YokaMart and let our platform sell them for you. We bring the shoppers, checkout and support.",
  },
  {
    icon: ShieldCheck,
    tone: "bg-mint text-emerald-700",
    title: "Your own store, your way",
    copy: "Ready for more control? Open your own Yoka Store, list products, set prices and manage orders and customers yourself from Merchant Studio.",
  },
  {
    icon: Heart,
    tone: "bg-rose text-rose-500",
    title: "People over policies",
    copy: "Real humans answer your messages 7 days a week. Delivery is priced clearly by zone across Nigeria, and returns stay free for 30 days.",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Shoppers find good things, easily",
    copy: "We curate products we would buy ourselves — tested for quality, priced honestly and backed by real support, so finding the right thing takes minutes, not hours.",
  },
  {
    number: "02",
    title: "Vendors without a store sell through us",
    copy: "Upload your products, set your stock and let YokaMart handle the storefront, checkout and shoppers. You focus on the product — we help you reach customers.",
  },
  {
    number: "03",
    title: "Or open your own Yoka Store",
    copy: "Want your own shopfront? Open a store in Merchant Studio and manage your products, pricing, orders and customers yourself, with our tools behind you.",
  },
];

const FOUNDERS = [
  {
    name: "Williams Progress",
    role: "Founder",
    photo: "/founders/williams-progress.jpg",
    position: "object-[50%_20%]",
    note: "Started YokaMart to make shopping easier for everyone — and to give every vendor, with or without a store, a simpler way to sell online.",
  },
  {
    name: "Barrister Kasemi Igwe Esq.",
    role: "Co-Founder",
    photo: "/founders/kasemi-igwe.jpg",
    position: "object-[50%_15%]",
    note: "Champions a fair, transparent marketplace where shoppers are protected, vendors are supported and every order is handled with care.",
  },
];

export default function AboutPage() {
  return (
    <div className="px-4 pt-5 pb-4 md:px-6 md:pt-7 xl:px-8">
      {/* Hero */}
      <section className="gradient-brand-soft relative overflow-hidden rounded-[32px] border border-white/80 p-6 md:p-9 xl:p-12">
        <div className="absolute -top-20 -left-16 h-64 w-64 rounded-full bg-white/60 blur-2xl" />
        <div className="absolute top-10 right-[44%] h-24 w-24 rounded-full border border-brand/15" />
        <div className="relative grid items-center gap-9 md:grid-cols-[1.05fr_0.95fr]">
          <div>
            <nav className="flex items-center gap-1.5 text-[11px] font-bold text-muted" aria-label="Breadcrumb">
              <Link href="/" className="transition hover:text-brand">
                Home
              </Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-ink">About us</span>
            </nav>
            <span className="eyebrow-pill mt-5">Our story</span>
            <h1 className="mt-4 text-[34px] leading-[1.02] font-extrabold tracking-[-0.045em] text-ink md:text-[44px] xl:text-[52px]">
              We make shopping easier — and selling{" "}
              <span className="font-serif font-normal text-brand italic">open to everyone.</span>
            </h1>
            <p className="mt-4 max-w-lg text-[13.5px] leading-relaxed text-ink-soft md:text-[15px]">
              YokaMart began with a simple idea: shopping should be easier, and selling online should be open to
              everyone. So we built one marketplace with two ways to sell — a platform that sells for vendors
              without a store, and a Merchant Studio that lets vendors open and run their own Yoka Store.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="btn-solid inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-white transition hover:brightness-105 active:scale-[0.98]"
              >
                Shop the edit
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/signup?role=owner"
                className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-6 py-3.5 text-sm font-bold text-ink transition hover:border-brand/30 hover:text-brand active:scale-[0.98]"
              >
                Create my store
              </Link>
            </div>
          </div>

          <div className="relative mx-auto h-[300px] w-full max-w-[460px] sm:h-[350px]">
            <div className="absolute top-2 left-0 h-[62%] w-[56%] rotate-[-5deg] overflow-hidden rounded-[28px] border-4 border-white/80 shadow-[0_28px_50px_-24px_rgba(30,20,90,0.55)]">
              <Image src="/products/pulse-headphones.jpg" alt="Pulse headphones on a yellow backdrop" fill sizes="260px" className="object-cover" />
            </div>
            <div className="absolute top-[22%] right-0 h-[50%] w-[46%] rotate-[5deg] overflow-hidden rounded-[26px] border-4 border-white/80 shadow-[0_28px_50px_-24px_rgba(30,20,90,0.55)]">
              <Image src="/products/form-chair.jpg" alt="Form lounge chair" fill sizes="220px" className="object-cover" />
            </div>
            <div className="absolute bottom-0 left-[14%] h-[42%] w-[42%] rotate-[2deg] overflow-hidden rounded-[24px] border-4 border-white/80 shadow-[0_28px_50px_-24px_rgba(30,20,90,0.55)]">
              <Image src="/products/amber-candle.jpg" alt="Amber and cedar candle" fill sizes="200px" className="object-cover" />
            </div>
            <div className="glass animate-floaty absolute top-[6%] right-[2%] z-10 rounded-2xl px-3.5 py-2.5 shadow-lg">
              <p className="text-[9.5px] font-extrabold tracking-[0.12em] text-brand uppercase">Since 2025</p>
              <p className="mt-0.5 text-xs font-extrabold text-ink">Brooklyn · Lagos</p>
            </div>
            <div className="glass animate-floaty-slow absolute bottom-[8%] right-[4%] z-10 flex items-center gap-2 rounded-2xl px-3.5 py-2.5 shadow-lg">
              <span className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} className="h-3 w-3 fill-[#f5b82e] text-[#f5b82e]" />
                ))}
              </span>
              <span className="text-[11px] font-extrabold text-ink">4.9 · 12k+ shoppers</span>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex items-center gap-3 rounded-[24px] border border-line bg-white p-4 shadow-[0_18px_40px_-34px_rgba(30,20,90,0.4)]"
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${stat.tone}`}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="text-[22px] leading-none font-extrabold tracking-[-0.03em] text-ink">{stat.value}</p>
                <p className="mt-1 text-[11px] font-semibold text-muted">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Story + values */}
      <section className="mt-12 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start xl:gap-14">
        <div>
          <span className="eyebrow-pill">Why YokaMart</span>
          <h2 className="mt-3 text-[30px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[38px]">
            A marketplace built to make things{" "}
            <span className="font-serif font-normal text-brand italic">easier for everyone.</span>
          </h2>
          <div className="mt-4 space-y-3.5 text-[13.5px] leading-relaxed text-ink-soft/85">
            <p>
              YokaMart started with a simple frustration: finding good everyday products online took too long, and
              brilliant vendors with great products struggled to get seen without building a whole store from
              scratch.
            </p>
            <p>
              Our answer is a marketplace that works for both sides. Shoppers get one trusted place to discover
              considered tech, audio, fashion and home essentials — with honest prices, clear delivery by zone
              across Nigeria and 30-day free returns. Vendors without a store can upload their products and sell
              through YokaMart while we handle the platform, checkout and reach.
            </p>
            <p>
              And for vendors who want to build their own brand, our Merchant Studio lets them open a Yoka Store and
              manage products, prices, orders and customers themselves. Two simple routes, one goal: make shopping
              easier and help good vendors sell.
            </p>
          </div>
          <Link
            href="#founders"
            className="mt-6 inline-flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 pr-5 transition hover:border-brand/25"
          >
            <span className="relative h-11 w-11 overflow-hidden rounded-full">
              <Image src="/founders/williams-progress.jpg" alt="Williams Progress" fill sizes="44px" className="object-cover object-[50%_20%]" />
            </span>
            <span>
              <span className="block text-xs font-extrabold text-ink">Williams Progress</span>
              <span className="block text-[10.5px] font-semibold text-muted">Founder, YokaMart · Meet the founders</span>
            </span>
            <ArrowUpRight className="ml-2 h-3.5 w-3.5 text-brand" />
          </Link>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          {VALUES.map((value) => {
            const Icon = value.icon;
            return (
              <article
                key={value.title}
                className="rounded-[26px] border border-line bg-white p-5 shadow-[0_20px_44px_-38px_rgba(30,20,90,0.45)] transition-colors duration-300 hover:border-brand/20"
              >
                <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${value.tone}`}>
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <h3 className="mt-4 text-[15px] font-extrabold tracking-[-0.015em] text-ink">{value.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{value.copy}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* How YokaMart works */}
      <section className="mt-12 rounded-[32px] bg-night px-6 py-9 text-white md:px-9 md:py-11">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-xl">
            <span className="eyebrow-pill eyebrow-pill-light">How YokaMart works</span>
            <h2 className="mt-3 text-[28px] leading-[1.05] font-extrabold tracking-[-0.04em] md:text-[34px]">
              One marketplace.{" "}
              <span className="font-serif font-normal text-brand-soft italic">Two ways to sell.</span>
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {["Easy shopping", "Sell through YokaMart", "Your own Yoka Store"].map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5 text-[10.5px] font-bold text-white/75"
              >
                <Check className="h-3 w-3 text-butter" strokeWidth={3} />
                {tag}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-3 md:gap-8">
          {STEPS.map((step) => (
            <div key={step.number} className="relative border-t border-white/12 pt-5">
              <span className="absolute -top-3 left-0 rounded-full bg-butter px-2.5 py-1 text-[10px] font-extrabold text-ink">
                {step.number}
              </span>
              <h3 className="mt-2 text-lg font-extrabold tracking-[-0.02em]">{step.title}</h3>
              <p className="mt-2 text-[12.5px] leading-relaxed text-white/60">{step.copy}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Founders */}
      <section id="founders" className="mt-12 scroll-mt-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow-pill">The people behind it</span>
            <h2 className="mt-2 max-w-2xl text-[28px] leading-[1.05] font-extrabold tracking-[-0.035em] text-ink md:text-[34px]">
              Meet the founders behind{" "}
              <span className="font-serif font-normal text-brand italic">the easier marketplace.</span>
            </h2>
          </div>
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2.5 text-xs font-bold text-ink transition hover:border-brand/30 hover:text-brand"
          >
            Come say hi
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-6 grid max-w-[860px] gap-4 md:grid-cols-2 lg:gap-5">
          {FOUNDERS.map((member) => (
            <article
              key={member.name}
              className="group overflow-hidden rounded-[30px] border border-line bg-white shadow-[0_22px_48px_-40px_rgba(30,20,90,0.45)]"
            >
              <div className="relative aspect-[4/4.35] w-full overflow-hidden bg-mist">
                <Image
                  src={member.photo}
                  alt={`${member.name}, ${member.role} of YokaMart`}
                  fill
                  sizes="(max-width: 768px) 100vw, 420px"
                  className={cn("object-cover transition-transform duration-500 group-hover:scale-[1.025]", member.position)}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1.5 text-[9.5px] font-extrabold tracking-[0.12em] text-ink uppercase backdrop-blur">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  {member.role}
                </span>
              </div>
              <div className="p-5 md:p-6">
                <h3 className="text-[20px] leading-tight font-extrabold tracking-[-0.03em] text-ink md:text-[22px]">
                  {member.name}
                </h3>
                <p className="mt-1 text-[10.5px] font-extrabold tracking-[0.1em] text-brand uppercase">
                  {member.role}, YokaMart
                </p>
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">{member.note}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="gradient-brand relative mt-12 overflow-hidden rounded-[32px] p-7 text-white md:p-10">
        <div className="absolute -top-20 -right-10 h-64 w-64 rounded-full border border-white/15" />
        <div className="absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <span className="eyebrow-pill eyebrow-pill-light">Ready when you are</span>
            <h2 className="mt-2.5 text-[28px] leading-[1.05] font-extrabold tracking-[-0.04em] md:text-[36px]">
              Find your next favourite thing — or open your own store.
            </h2>
            <p className="mt-2.5 max-w-lg text-[13px] leading-relaxed text-white/75">
              Twenty carefully chosen essentials, zone-based delivery across all 36 states + FCT and a 30-day
              no-stress return window. Vendors, step in and start selling in minutes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-extrabold text-ink transition hover:bg-butter active:scale-[0.98]"
            >
              Shop all products
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/signup?role=owner"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20 active:scale-[0.98]"
            >
              Create my store
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
