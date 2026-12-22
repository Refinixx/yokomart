"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CloudOff,
  Download,
  Monitor,
  Search,
  Share,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  WifiOff,
} from "lucide-react";
import Logo from "@/components/brand/Logo";
import InstallAppButton from "@/components/pwa/InstallAppButton";
import { usePwa } from "@/components/providers/PwaProvider";
import { cn } from "@/lib/format";

const STEPS = [
  {
    icon: Monitor,
    title: "Chrome / Edge desktop",
    copy: "Click the install icon in the address bar, or open Menu → Cast, save and share → Install page as app.",
  },
  {
    icon: Smartphone,
    title: "Android",
    copy: "Open the browser menu and choose Install app or Add to Home screen.",
  },
  {
    icon: Share,
    title: "iPhone / iPad",
    copy: "In Safari tap Share, scroll down and choose Add to Home Screen.",
  },
];

export default function DownloadView() {
  const { canInstall, isInstalled, isOnline, swReady } = usePwa();

  const installStatus = isInstalled
    ? "Installed"
    : canInstall
      ? "Ready — one click"
      : "Browser menu";

  return (
    <div className="relative min-h-screen overflow-hidden bg-paper text-ink">
      <div className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-[var(--ui-lilac)] opacity-70 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-28 h-[440px] w-[440px] rounded-full bg-[var(--ui-brand-soft)] opacity-20 blur-3xl" />

      <header className="relative z-10 mx-auto flex h-[74px] w-full max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
        <Logo className="h-7" priority />
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[10.5px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand"
          >
            Back to storefront
          </Link>
          <Link
            href="/login"
            className="hidden h-9 items-center gap-1.5 rounded-full bg-brand px-3.5 text-[10.5px] font-extrabold text-white transition-colors duration-200 hover:bg-brand-deep sm:inline-flex"
          >
            Sign in
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-14 md:px-8">
        <div className="rounded-[34px] border border-line/70 bg-white p-3 shadow-[0_46px_110px_-64px_rgba(12,44,34,0.45)] sm:p-5 md:rounded-[40px] md:p-7">
          <div className="grid items-center gap-8 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10">
            <section className="min-w-0 px-2 py-3 sm:px-4 md:px-5 lg:py-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-lilac/70 px-3 py-1.5 text-[9.5px] font-extrabold tracking-[0.14em] text-brand-deep uppercase">
                <Sparkles className="h-3 w-3" /> YokaMart app &middot; Progressive Web App
              </span>
              <h1 className="mt-4 text-[34px] leading-[1.02] font-extrabold tracking-[-0.045em] text-ink sm:text-[42px] md:text-[48px]">
                Shop YokaMart.
                <span className="mt-1 block font-serif text-[1.08em] leading-[0.95] font-normal tracking-[-0.02em] text-brand italic">
                  installed &amp; offline.
                </span>
              </h1>
              <p className="mt-4 max-w-lg text-[13px] leading-relaxed font-medium text-ink-soft/80 md:text-[14px]">
                Install YokaMart as a real app on your desktop or phone. It opens in its own window with the same green storefront,
                saved bag, favourites and demo account &mdash; and keeps working when you go offline.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <InstallAppButton variant="primary" label="Install YokaMart app" />
                <Link
                  href="/"
                  className="inline-flex h-[52px] items-center justify-center gap-2 rounded-2xl border border-line bg-white px-6 text-[13px] font-extrabold text-ink transition-colors duration-200 hover:border-brand/30 hover:text-brand"
                >
                  <Store className="h-4 w-4" />
                  Open storefront
                </Link>
              </div>
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] font-semibold text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand" /> Free demo install
                </span>
                <span>&middot;</span> No app store needed
                <span>&middot;</span> Works on any HTTPS host
              </p>

              <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {[
                  { icon: Download, title: "One-click install", copy: "Add to desktop, dock, home screen or app list." },
                  { icon: WifiOff, title: "Works offline", copy: "Cached pages open even when you're offline." },
                  { icon: Monitor, title: "Desktop + mobile", copy: "Responsive standalone window on every device." },
                  { icon: ShieldCheck, title: "Data stays local", copy: "Bag, favourites and accounts live in your browser." },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex items-start gap-3 rounded-[20px] border border-line bg-paper/45 px-3.5 py-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-brand-deep">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11.5px] font-extrabold text-ink">{item.title}</p>
                        <p className="mt-0.5 text-[10px] leading-relaxed font-medium text-muted">{item.copy}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* App preview */}
            <section className="relative min-w-0">
              <div className="relative overflow-hidden rounded-[30px] border border-line/80 bg-paper/70 p-3 sm:p-5">
                <div className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full bg-[var(--ui-brand-soft)] opacity-25 blur-3xl" />
                <div className="relative overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_30px_70px_-45px_rgba(12,44,34,0.5)]">
                  <div className="flex items-center gap-2 border-b border-line/70 bg-paper/70 px-3.5 py-2.5">
                    <span className="flex gap-1.5" aria-hidden="true">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#ff6b5e]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#f6cf4f]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#34c759]" />
                    </span>
                    <span className="mx-auto hidden items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-[9px] font-bold text-muted sm:inline-flex">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> YokaMart app &middot; installed
                    </span>
                    <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[8.5px] font-extrabold text-emerald-700 sm:ml-0">
                      <Check className="h-2.5 w-2.5" strokeWidth={3.4} /> Standalone
                    </span>
                  </div>

                  <div className="gradient-brand relative overflow-hidden px-4 py-5 text-white sm:px-5">
                    <div className="pointer-events-none absolute -top-10 -right-8 h-28 w-28 rounded-full border border-white/15" />
                    <div className="pointer-events-none absolute -bottom-12 -left-6 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
                    <div className="relative flex items-center justify-between gap-3">
                      <Logo variant="light" href={null} className="h-6" priority={false} />
                      <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[8.5px] font-extrabold tracking-[0.12em] uppercase backdrop-blur">
                        Installed
                      </span>
                    </div>
                    <p className="relative mt-5 max-w-[260px] text-[22px] leading-[1.04] font-extrabold tracking-[-0.035em] sm:text-[26px]">
                      Good design.
                      <br />
                      <span className="font-serif font-normal text-[var(--ui-accent-light)] italic">All in one app.</span>
                    </p>
                    <div className="relative mt-4 flex items-center gap-2 rounded-2xl border border-white/20 bg-white/12 px-3 py-2.5 backdrop-blur">
                      <Search className="h-3.5 w-3.5 text-white/70" />
                      <span className="text-[10px] font-semibold text-white/70">Search products, brands&hellip;</span>
                    </div>
                  </div>

                  <div className="space-y-3 p-3.5 sm:p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[9px] font-extrabold tracking-[0.14em] text-brand uppercase">Featured picks</p>
                        <p className="mt-0.5 text-[13px] font-extrabold text-ink">Ready for your bag</p>
                      </div>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lilac text-brand-deep">
                        <ShoppingBag className="h-4 w-4" />
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { name: "Pulse Studio Headphones", price: "$229.00", image: "/products/pulse-headphones.jpg" },
                        { name: "Halo Smartwatch S2", price: "$189.00", image: "/products/halo-smartwatch.jpg" },
                      ].map((product) => (
                        <div key={product.name} className="overflow-hidden rounded-[18px] border border-line bg-paper/40 p-2">
                          <span className="relative block aspect-[4/3] overflow-hidden rounded-[13px] bg-mist">
                            <Image src={product.image} alt="" fill sizes="180px" className="object-cover" />
                          </span>
                          <p className="mt-2 truncate text-[9.5px] font-extrabold text-ink">{product.name}</p>
                          <p className="mt-0.5 text-[9px] font-extrabold text-brand">{product.price}</p>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-paper/50 px-3 py-2.5">
                      <span className="inline-flex items-center gap-2 text-[10px] font-extrabold text-ink">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-mint text-emerald-700">
                          <CloudOff className="h-3.5 w-3.5" />
                        </span>
                        Opens offline
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-1 text-[8.5px] font-extrabold tracking-[0.06em] text-muted uppercase">
                        Local-first demo
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 grid gap-2 sm:grid-cols-3">
                  <StatusPill label="Install state" value={installStatus} active={isInstalled || canInstall} />
                  <StatusPill label="Connection" value={isOnline ? "Online" : "Offline mode"} active={isOnline} />
                  <StatusPill label="Cache" value={swReady ? "Offline ready" : "Warms in production"} active={swReady} />
                </div>
              </div>
            </section>
          </div>
        </div>

        <section className="mt-6 grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="rounded-[30px] border border-line/70 bg-white p-5 md:p-6">
            <span className="eyebrow-pill">Install steps</span>
            <h2 className="mt-3 text-[22px] leading-tight font-extrabold tracking-[-0.035em] text-ink md:text-[26px]">
              Add YokaMart in <span className="font-serif font-normal text-brand italic">seconds.</span>
            </h2>
            <p className="mt-2 text-[12px] leading-relaxed font-medium text-muted">
              If the install button opens your browser&apos;s prompt, accept it and you&apos;re done. Otherwise use the matching
              steps below.
            </p>
            <div className="mt-4 space-y-2.5">
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div key={step.title} className="flex items-start gap-3 rounded-[20px] border border-line bg-paper/45 p-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-deep">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12px] font-extrabold text-ink">
                        <span className="mr-1.5 text-brand">0{index + 1}</span>
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed font-medium text-muted">{step.copy}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[30px] bg-[var(--ui-night)] p-5 text-white md:p-6">
            <div className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full bg-[var(--ui-brand)] opacity-30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full border border-white/10" />
            <span className="relative inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[9.5px] font-extrabold tracking-[0.14em] text-[var(--ui-accent-light)] uppercase">
              <WifiOff className="h-3 w-3" /> Live or offline
            </span>
            <h2 className="relative mt-3 text-[22px] leading-tight font-extrabold tracking-[-0.035em] md:text-[26px]">
              View it with localhost running &mdash;{" "}
              <span className="font-serif font-normal text-[var(--ui-accent-light)] italic">or not.</span>
            </h2>
            <p className="relative mt-2 max-w-lg text-[12px] leading-relaxed text-white/65">
              The first visit warms the offline cache. After that, the installed app and recently visited pages open from your device
              even when the local server is stopped.
            </p>
            <ol className="relative mt-5 space-y-3">
              {[
                { title: "Open the app online once", copy: "Browse YokaMart while online so the installed app can save its pages for offline use." },
                { title: "Install the app", copy: "Tap Install YokaMart app. The service worker stores the app shell, pages, styles, scripts and images on your device." },
                { title: "Stop localhost — keep browsing", copy: "Stop the server with Ctrl+C (or turn off Wi-Fi) and reopen the installed app or cached URL. Local demo data stays intact." },
              ].map((item, index) => (
                <li key={item.title} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-extrabold text-brand-deep">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-extrabold text-white">{item.title}</p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed font-medium text-white/55">{item.copy}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="relative mt-5 flex items-start gap-2 rounded-2xl border border-white/12 bg-white/[0.06] px-3.5 py-3 text-[10px] leading-relaxed font-semibold text-white/55">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ui-accent-light)]" />
              Install prompts require a production build served over localhost or HTTPS. Checkout, orders and payments remain demo
              flows stored in this browser.
            </p>
          </div>
        </section>

        <p className="mt-5 text-center text-[9.5px] font-semibold text-muted/80">
          YokaMart Progressive Web App &middot; Desktop &amp; mobile install &middot; Offline-ready after the first visit
        </p>
      </main>
    </div>
  );
}

function StatusPill({ label, value, active }: { label: string; value: string; active: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-2xl border border-line bg-white px-3 py-2.5">
      <span
        className={cn(
          "h-2 w-2 shrink-0 rounded-full",
          active ? "bg-emerald-500" : "bg-amber-400",
        )}
      />
      <span className="min-w-0">
        <span className="block text-[8px] font-extrabold tracking-[0.12em] text-muted uppercase">{label}</span>
        <span className="mt-0.5 block truncate text-[10px] font-extrabold text-ink">{value}</span>
      </span>
    </div>
  );
}
