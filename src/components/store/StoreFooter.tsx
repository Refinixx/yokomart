"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUp, Camera, Check, Play, Send } from "lucide-react";
import Image from "next/image";
import { useStore } from "@/components/providers/StoreProvider";
import { triggerEmail } from "@/lib/email-trigger";
import { useSettings } from "@/lib/settings";
import { useStorefrontConfig } from "@/lib/storefront";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { label: "All products", href: "/shop" },
      { label: "New in", href: "/shop?category=new" },
      { label: "Tech & desk", href: "/shop?category=tech" },
      { label: "Audio", href: "/shop?category=audio" },
      { label: "Fashion", href: "/shop?category=fashion" },
      { label: "Deals", href: "/shop?category=deals" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "About us", href: "/about" },
      { label: "Contact us", href: "/contact" },
      { label: "Track your order", href: "/account?tab=orders" },
      { label: "Shipping & returns", href: "/privacy#shipping" },
      { label: "Returns & refunds", href: "/privacy#returns" },
      { label: "Email preferences", href: "/email-preferences" },
      { label: "FAQs", href: "/contact#faq" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "My account", href: "/account" },
      { label: "Your orders", href: "/account?tab=orders" },
      { label: "Your bag", href: "/cart" },
      { label: "Download app", href: "/download" },
      { label: "Create my store", href: "/signup?role=owner", accent: true },
      { label: "Yoka Store", href: "/admin/integrations" },
    ],
  },
];

function Coin({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff1a6,#f6cf4f_55%,#d99b1c)] shadow-[0_10px_20px_-8px_rgba(0,0,0,0.45)] ${className ?? ""}`}
    />
  );
}

export default function StoreFooter() {
  const { pushToast } = useStore();
  const settings = useSettings();
  const storefront = useStorefrontConfig();
  const footerCfg = storefront.footer;
  const store = settings.store;
  const storeName = store.name?.trim() || "YokaMart";
  const scrollToTop = () => {
    window.dispatchEvent(new CustomEvent("yokomart:scroll-to-top"));
  };
  const [topEmail, setTopEmail] = useState("");
  const [clubEmail, setClubEmail] = useState("");
  const [topSubscribed, setTopSubscribed] = useState(false);
  const [clubSubscribed, setClubSubscribed] = useState(false);

  const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

  const subscribe = (value: string, setValue: (v: string) => void, onDone: () => void, setDone: (v: boolean) => void) => {
    if (!validEmail(value)) {
      pushToast("Check your email", "Enter a valid email address to join the list.", "error");
      return;
    }
    setValue("");
    setDone(true);
    onDone();
  };

  const socials = [
    { label: "YokaMart on Instagram", icon: Camera, message: "Find us @yokomart on Instagram" },
    { label: "YokaMart on YouTube", icon: Play, message: "Product films are coming to YouTube soon" },
    { label: "YokaMart Journal", icon: Send, message: "The YokaMart Journal launches soon" },
  ];
  const socialButtons = socials.map((social) => {
    const Icon = social.icon;
    return (
      <button
        key={social.label}
        type="button"
        onClick={() => pushToast(social.message, "Follow along — more from the studio soon.", "info")}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-white/75 transition-colors duration-200 hover:border-[var(--ui-accent-light)] hover:text-[var(--ui-accent-light)]"
        aria-label={social.label}
      >
        <Icon className="h-4 w-4" />
      </button>
    );
  });

  return (
    <footer className="relative isolate overflow-hidden bg-[var(--ui-night)] text-white">
      {/* Tinted decorative background — adapts to the storefront accent colour */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[var(--ui-night)]">
        <img
          src="/images/footer-bg.jpg"
          alt=""
          className="h-full w-full object-cover object-center opacity-[0.2] mix-blend-luminosity grayscale"
        />
        <div className="site-footer-sheen absolute inset-0" />
      </div>

      {/* Newsletter */}
      {footerCfg.showNewsletter ? (
      <section className="relative px-5 pt-14 pb-0 text-center md:pt-20">
        {footerCfg.showCoins ? (
          <>
            <Coin className="top-14 left-[5%] hidden h-8 w-8 sm:block lg:top-20 lg:left-[9%] lg:h-11 lg:w-11" />
            <Coin className="top-24 right-[5%] hidden h-4 w-4 sm:block lg:right-[10%] lg:h-6 lg:w-6" />
          </>
        ) : null}

        <div className="relative mx-auto max-w-3xl">
          <h2 className="font-display text-[72px] leading-[0.86] tracking-[0.005em] text-white uppercase sm:text-[100px] md:text-[124px] lg:text-[136px]">
            Newsletter
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-[13px] leading-relaxed text-white/75 md:text-sm">
            {storeName} also has a newsletter! On the agenda: new drops, member prices and genuinely useful finds
            for everyday life — delivered to your inbox every week.
          </p>
          <p className="mt-6 text-sm font-extrabold text-white md:text-[15px]">Sign up for free!</p>

          {topSubscribed ? (
            <div className="footer-accent-border footer-accent-bg mx-auto mt-4 flex max-w-md items-center justify-center gap-3 rounded-full border px-5 py-3.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--ui-accent-light)] text-ink">
                <Check className="h-4 w-4" strokeWidth={3} />
              </span>
              <p className="text-xs font-extrabold text-white md:text-[13px]">
                You&apos;re in — use <span className="footer-accent-text">WELCOME15</span> for 15% off your first order.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const email = topEmail.trim();
                subscribe(topEmail, setTopEmail, () => {
                  setTopSubscribed(true);
                  triggerEmail("newsletter_welcome", email, {
                    toName: email.split("@")[0],
                    vars: { email, firstName: email.split("@")[0].split(/[._-]/)[0] || "there" },
                    source: "footer-newsletter",
                  });
                  pushToast("You're on the list", "Your 15% welcome code is WELCOME15 — see you at checkout.", "success");
                }, setTopSubscribed);
              }}
              className="mx-auto mt-4 flex max-w-[520px] flex-col gap-2.5 sm:flex-row"
            >
              <label className="flex-1">
                <span className="sr-only">Email address</span>
                <input
                  type="email"
                  value={topEmail}
                  onChange={(event) => setTopEmail(event.target.value)}
                  placeholder="Enter your email address"
                  className="h-[52px] w-full rounded-full border border-transparent bg-white px-6 text-sm font-semibold text-ink placeholder:text-muted/70 focus:border-[var(--ui-accent-light)] focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="inline-flex h-[52px] shrink-0 items-center justify-center rounded-full bg-[var(--ui-accent-light)] px-7 text-[13px] font-extrabold tracking-[0.04em] text-ink uppercase transition hover:brightness-105 active:scale-[0.98]"
              >
                Subscribe me
              </button>
            </form>
          )}
          <p className="mt-3 text-[10.5px] font-medium text-white/45">
            By signing up you agree to our{" "}
            <Link href="/privacy" className="font-bold text-white/65 underline decoration-white/25 underline-offset-2 transition hover:text-white">
              Privacy Policy
            </Link>
            .
          </p>
        </div>

        <div className="relative mx-auto mt-8 flex max-w-[1520px] items-center justify-center md:mt-10" aria-hidden="true">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-white/20 to-white/8" />
          <span className="mx-4 h-1.5 w-1.5 rounded-full bg-[var(--ui-accent-light)] shadow-[0_0_16px_rgba(var(--ui-accent-light-rgb),0.65)]" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-white/20 to-white/8" />
        </div>
      </section>
      ) : null}

      {/* Links + giant wordmark */}
      <div className="relative px-5 pt-4 pb-28 md:px-10 md:pt-5 md:pb-8 xl:px-16">
        <div className="relative mx-auto max-w-[1520px]">
          <div className={`grid gap-9 ${footerCfg.showColumns && footerCfg.showClub ? "sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1.55fr] lg:gap-10" : footerCfg.showClub ? "max-w-md" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
            {footerCfg.showColumns ? COLUMNS.map((column) => (
              <div key={column.title}>
                <h3 className="text-[11px] font-extrabold tracking-[0.12em] text-white uppercase">
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className={
                          "accent" in link && link.accent
                            ? "footer-accent-text text-[12.5px] font-bold transition hover:text-white"
                            : "text-[12.5px] font-medium text-white/65 transition hover:text-white"
                        }
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )) : null}

            {footerCfg.showClub ? (
            <div>
              <h3 className="text-[11px] font-extrabold tracking-[0.12em] text-white uppercase">
                Join the Yoka Club
              </h3>
              <p className="mt-4 max-w-sm text-[12.5px] leading-relaxed text-white/65">
                Receive exclusive tips, early access to drops and member-only prices from YokaMart. It&apos;s free!
              </p>
              {clubSubscribed ? (
                <p className="footer-accent-border footer-accent-bg footer-accent-text mt-4 inline-flex items-center gap-2 rounded-full border px-4 py-3 text-xs font-extrabold">
                  <Check className="h-4 w-4" strokeWidth={3} />
                  You&apos;re in — see you at the next drop.
                </p>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const email = clubEmail.trim();
                    subscribe(clubEmail, setClubEmail, () => {
                      setClubSubscribed(true);
                      triggerEmail("yoka_club_welcome", email, {
                        toName: email.split("@")[0],
                        vars: { email, firstName: email.split("@")[0].split(/[._-]/)[0] || "there" },
                        source: "footer-yoka-club",
                      });
                      pushToast("Welcome to Yoka Club", "Early access and member prices are now yours.", "success");
                    }, setClubSubscribed);
                  }}
                  className="mt-4 flex max-w-md flex-col gap-2.5 sm:flex-row"
                >
                  <label className="flex-1">
                    <span className="sr-only">Email for Yoka Club</span>
                    <input
                      type="email"
                      value={clubEmail}
                      onChange={(event) => setClubEmail(event.target.value)}
                      placeholder="Enter your email"
                      className="h-11 w-full rounded-full border border-white/10 bg-white/[0.08] px-5 text-xs font-semibold text-white placeholder:text-white/35 focus:border-[var(--ui-accent-light)] focus:outline-none"
                    />
                  </label>
                  <button
                    type="submit"
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[var(--ui-accent-light)] px-6 text-[11.5px] font-extrabold tracking-[0.05em] text-ink uppercase transition hover:brightness-105 active:scale-[0.98]"
                  >
                    Submit
                  </button>
                </form>
              )}
              <p className="mt-2.5 text-[10px] font-medium text-white/40">
                By signing up, you agree to our{" "}
                <Link href="/privacy" className="font-bold text-white/60 underline decoration-white/20 underline-offset-2 transition hover:text-white">
                  privacy policy
                </Link>
                .
              </p>
              {footerCfg.showSocials ? (
                <div className="mt-4 flex items-center gap-2.5">{socialButtons}</div>
              ) : null}
            </div>
            ) : null}
          </div>

          {!footerCfg.showClub && footerCfg.showSocials ? (
            <div className="mt-8 flex flex-wrap items-center gap-2.5">{socialButtons}</div>
          ) : null}

          {footerCfg.showGiantLogo ? (
            <div className="relative mt-10 select-none md:mt-14" aria-hidden="true">
              {footerCfg.showCoins ? (
                <>
                  <Coin className="absolute -top-7 left-1 hidden h-5 w-5 sm:block md:left-4 md:h-6 md:w-6" />
                  <Coin className="absolute -top-5 right-2 hidden h-4 w-4 sm:block md:right-6 md:h-6 md:w-6" />
                </>
              ) : null}
              <Image
                src="/logo/yokomart-wordmark-white.svg"
                alt=""
                width={934}
                height={206}
                sizes="(max-width: 768px) 100vw, 1520px"
                className="h-auto w-full"
              />
            </div>
          ) : null}

          {footerCfg.showLegal || footerCfg.showBackToTop ? (
            <div className="mt-6 flex flex-col gap-3 text-[10.5px] leading-relaxed font-medium text-white/45 md:mt-8 lg:flex-row lg:items-start lg:justify-between">
              {footerCfg.showLegal ? (
                <p className="max-w-2xl">
                  {footerCfg.copyright.trim() ||
                    `© 2026 ${storeName}. All rights reserved. ${store.address} ${store.description} Prices include applicable taxes where noted; delivery and taxes are confirmed at checkout.`}
                </p>
              ) : (
                <span aria-hidden="true" />
              )}
              <div className="flex shrink-0 flex-col items-start gap-3.5 lg:items-end">
                {footerCfg.showBackToTop ? (
                  <button
                    type="button"
                    onClick={scrollToTop}
                    aria-label="Scroll back to top"
                    className="group inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] py-1.5 pr-4 pl-1.5 text-[10px] font-extrabold tracking-[0.14em] text-white/80 uppercase backdrop-blur transition-all duration-300 hover:border-[var(--ui-accent-light)] hover:bg-[var(--ui-accent-light)] hover:text-ink active:scale-[0.97]"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-[var(--ui-accent-light)] transition-colors duration-300 group-hover:bg-ink/10 group-hover:text-ink">
                      <ArrowUp className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5" />
                    </span>
                    Back to top
                  </button>
                ) : null}
                {footerCfg.showLegal ? (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <Link href="/about" className="transition hover:text-white">
                      About us
                    </Link>
                    <Link href="/contact" className="transition hover:text-white">
                      Contact us
                    </Link>
                    <Link href="/contact#faq" className="transition hover:text-white">
                      FAQs
                    </Link>
                    <Link href="/privacy" className="transition hover:text-white">
                      Privacy &amp; legal
                    </Link>
                    <Link href="/terms" className="inline-flex items-center gap-1 transition hover:text-white">
                      Terms &amp; conditions
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
