"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bell, Check, Mail, Send, ShieldCheck, Sparkles } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { nameFromEmail } from "@/lib/auth";
import { triggerEmail } from "@/lib/email-trigger";
import { cn } from "@/lib/format";

const PREFS = [
  { key: "orderUpdates", title: "Order updates & receipts", copy: "Order confirmations, shipping updates, delivery notices and receipts.", required: true },
  { key: "drops", title: "New drops & member prices", copy: "Early access to Thursday drops and member-only prices.", required: false },
  { key: "club", title: "Yoka Club & rewards", copy: "Points balance, member perks and birthday treats.", required: false },
  { key: "weekly", title: "Weekly edit newsletter", copy: "A handpicked edit of new arrivals, guides and offers each week.", required: false },
  { key: "sms", title: "Delivery SMS", copy: "A quick text when your courier is nearby.", required: false },
] as const;

type PrefKey = (typeof PREFS)[number]["key"];

export default function EmailPreferencesView({ initialEmail = "", initialUnsubscribe = false }: { initialEmail?: string; initialUnsubscribe?: boolean }) {
  const [email, setEmail] = useState(initialEmail);
  const [prefs, setPrefs] = useState<Record<PrefKey, boolean>>({
    orderUpdates: true,
    drops: true,
    club: true,
    weekly: true,
    sms: false,
  });
  const [unsubscribed, setUnsubscribed] = useState(initialUnsubscribe);
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const validEmail = () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const savePreferences = () => {
    if (!validEmail()) {
      setStatus({ tone: "error", text: "Enter the email address linked to your YokaMart account." });
      return;
    }
    const clean = email.trim().toLowerCase();
    triggerEmail("email_preferences", clean, {
      toName: nameFromEmail(clean),
      vars: { email: clean, preferences: prefs },
      source: "email-preferences-page",
    });
    setStatus({ tone: "ok", text: `Preferences saved. A confirmation email is on its way to ${clean}.` });
  };

  const unsubscribe = () => {
    if (!validEmail()) {
      setStatus({ tone: "error", text: "Enter the email address you want to unsubscribe." });
      return;
    }
    const clean = email.trim().toLowerCase();
    triggerEmail("unsubscribe", clean, {
      toName: nameFromEmail(clean),
      vars: { email: clean, preferences: { ...prefs, drops: false, club: false, weekly: false } },
      source: "email-preferences-page",
    });
    setUnsubscribed(true);
    setPrefs((current) => ({ ...current, drops: false, club: false, weekly: false }));
    setStatus({ tone: "ok", text: `${clean} has been unsubscribed from marketing emails. Order updates and receipts will still arrive.` });
  };

  const resubscribe = () => {
    if (!validEmail()) {
      setStatus({ tone: "error", text: "Enter your email address to rejoin the list." });
      return;
    }
    const clean = email.trim().toLowerCase();
    const nextPrefs = { ...prefs, drops: true, club: true, weekly: true };
    setPrefs(nextPrefs);
    setUnsubscribed(false);
    triggerEmail("email_preferences", clean, {
      toName: nameFromEmail(clean),
      vars: { email: clean, preferences: nextPrefs },
      source: "email-preferences-page",
    });
    triggerEmail("newsletter_welcome", clean, {
      toName: nameFromEmail(clean),
      vars: { email: clean, firstName: nameFromEmail(clean).split(/\s+/)[0] },
      source: "email-preferences-page",
    });
    setStatus({ tone: "ok", text: `Welcome back! ${clean} is subscribed again — your 15% code WELCOME15 is in your inbox.` });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-paper px-3 py-4 text-ink sm:px-5 sm:py-6 lg:px-8">
      <div className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-[var(--ui-lilac)] opacity-70 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-28 h-[420px] w-[420px] rounded-full bg-[var(--ui-brand-soft)] opacity-20 blur-3xl" />

      <header className="relative z-10 mx-auto mb-4 flex w-full max-w-[1040px] items-center justify-between gap-3 px-1 sm:mb-5">
        <Logo className="h-7" priority />
        <Link
          href="/"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[10.5px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand"
        >
          Back to storefront
        </Link>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[1040px]">
        <div className="rounded-[34px] border border-line/70 bg-white p-3 shadow-[0_46px_110px_-64px_rgba(12,44,34,0.45)] sm:p-4 md:rounded-[40px] md:p-6">
          <div className="relative overflow-hidden rounded-[26px] bg-[var(--ui-night)] p-6 text-white md:p-8">
            <div className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full bg-[var(--ui-brand)] opacity-30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-12 h-48 w-48 rounded-full border border-white/10" />
            <div className="relative flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-lg">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[9px] font-extrabold tracking-[0.16em] text-[var(--ui-accent-light)] uppercase">
                  <Mail className="h-3 w-3" /> Email preferences
                </span>
                <h1 className="mt-3 text-[30px] leading-[1.03] font-extrabold tracking-[-0.045em] md:text-[38px]">
                  Choose what lands in{" "}
                  <span className="font-serif font-normal text-[var(--ui-accent-light)] italic">your inbox.</span>
                </h1>
                <p className="mt-2.5 max-w-md text-[12.5px] leading-relaxed text-white/65">
                  Order receipts, delivery updates and security alerts always arrive. Pick the extras you want &mdash; or
                  unsubscribe from marketing in one click.
                </p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-[10px] font-extrabold text-white/70">
                <ShieldCheck className="h-4 w-4 text-[var(--ui-accent-light)]" /> One click to change your mind
              </span>
            </div>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <section className="min-w-0 space-y-4 p-1 sm:p-2">
              <label className="block">
                <span className="field-label !mb-1.5">Email address</span>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setStatus(null);
                    }}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="h-[48px] w-full rounded-2xl border border-line bg-paper/40 pr-4 pl-11 text-[13px] font-semibold text-ink outline-none transition placeholder:font-medium placeholder:text-muted/70 focus:border-brand/60 focus:bg-white"
                  />
                </div>
              </label>

              <div className="space-y-2.5">
                {PREFS.map((pref) => {
                  const checked = prefs[pref.key];
                  const disabled = pref.required || (unsubscribed && !pref.required);
                  return (
                    <label
                      key={pref.key}
                      className={cn(
                        "flex items-start justify-between gap-4 rounded-[20px] border p-4 transition-colors duration-200",
                        checked ? "border-brand/25 bg-lilac/30" : "border-line bg-paper/40",
                        disabled && "opacity-70",
                      )}
                    >
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-2 text-[12px] font-extrabold text-ink">
                          {pref.title}
                          {pref.required ? <span className="rounded-full bg-mint px-2 py-0.5 text-[8.5px] font-extrabold text-emerald-700 uppercase">Always on</span> : null}
                        </span>
                        <span className="mt-1 block text-[10.5px] leading-relaxed font-medium text-muted">{pref.copy}</span>
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={checked}
                        aria-label={pref.title}
                        disabled={disabled}
                        onClick={() => setPrefs((current) => ({ ...current, [pref.key]: !current[pref.key] }))}
                        className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors duration-200 disabled:cursor-not-allowed", checked ? "bg-brand" : "bg-[#dcd8e8]")}
                      >
                        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all duration-200", checked ? "left-[22px]" : "left-0.5")} />
                      </button>
                    </label>
                  );
                })}
              </div>

              {status ? (
                <p className={cn("rounded-2xl px-4 py-3 text-[11px] leading-relaxed font-bold", status.tone === "ok" ? "bg-mint text-emerald-800" : "bg-rose text-rose-600")}>
                  {status.text}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={savePreferences}
                  className="btn-solid inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-5 text-xs font-extrabold text-white transition hover:brightness-105"
                >
                  <Check className="h-4 w-4" /> Save preferences
                </button>
                {unsubscribed ? (
                  <button
                    type="button"
                    onClick={resubscribe}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-brand/25 bg-lilac/40 px-5 text-xs font-extrabold text-brand-deep transition hover:bg-lilac"
                  >
                    <Sparkles className="h-4 w-4" /> Resubscribe to marketing
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={unsubscribe}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-5 text-xs font-extrabold text-ink-soft transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    Unsubscribe from marketing
                  </button>
                )}
              </div>
            </section>

            <aside className="min-w-0 space-y-3">
              <div className="rounded-[24px] border border-line bg-paper/50 p-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-brand-deep">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <h2 className="mt-3 text-[13px] font-extrabold text-ink">What you&apos;ll always receive</h2>
                <p className="mt-1 text-[10.5px] leading-relaxed font-medium text-muted">
                  Transactional emails are tied to your orders and account security, so they&apos;re sent even after unsubscribing
                  from marketing:
                </p>
                <ul className="mt-3 space-y-1.5 text-[10.5px] font-semibold text-ink-soft">
                  {["Order confirmations & receipts", "Shipping & delivery updates", "Password & sign-in alerts", "Refund & return notices", "Seller verification & store updates"].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" strokeWidth={3} /> {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[24px] bg-[var(--ui-night)] p-4 text-white">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[var(--ui-accent-light)]">
                  <Bell className="h-4 w-4" />
                </span>
                <h2 className="mt-3 text-[12.5px] font-extrabold">Want fewer emails?</h2>
                <p className="mt-1 text-[10.5px] leading-relaxed text-white/60">
                  Switch off the topics you don&apos;t need above and keep only the ones you love. Changes apply instantly and
                  we&apos;ll email you a confirmation.
                </p>
                <Link href="/account" className="mt-3 inline-flex items-center gap-1.5 text-[10.5px] font-extrabold text-[var(--ui-accent-light)] transition hover:text-white">
                  Open my account <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <Link
                href="/contact"
                className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-[10.5px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand"
              >
                <Send className="h-3.5 w-3.5" /> Need help? Contact support
              </Link>
            </aside>
          </div>
        </div>
        <p className="mt-4 text-center text-[9.5px] font-semibold text-muted/80">
          Demo email preferences &middot; confirmation emails are recorded in the browser demo outbox.
        </p>
      </main>
    </div>
  );
}
