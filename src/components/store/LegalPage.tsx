import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export interface LegalTocItem {
  id: string;
  label: string;
  hint?: string;
}

interface LegalPageShellProps {
  current: "Privacy & legal" | "Terms & conditions";
  eyebrow: string;
  title: string;
  accent: string;
  intro: string;
  updated: string;
  toc: LegalTocItem[];
  children: ReactNode;
}

export function LegalPageShell({
  current,
  eyebrow,
  title,
  accent,
  intro,
  updated,
  toc,
  children,
}: LegalPageShellProps) {
  return (
    <div className="px-4 pt-5 pb-14 md:px-6 md:pt-7 xl:px-8">
      <div className="mx-auto max-w-[1180px]">
        {/* Hero */}
        <section className="gradient-brand-soft relative overflow-hidden rounded-[32px] border border-white/80 p-6 md:p-9 xl:p-11">
          <div className="pointer-events-none absolute -top-20 -left-14 h-64 w-64 rounded-full bg-white/60 blur-2xl" />
          <div className="pointer-events-none absolute top-10 right-[42%] h-24 w-24 rounded-full border border-brand/15" />
          <div className="pointer-events-none absolute -right-10 -bottom-20 h-56 w-56 rounded-full border border-brand/10" />
          <div className="relative">
            <nav className="flex items-center gap-1.5 text-[11px] font-bold text-muted" aria-label="Breadcrumb">
              <Link href="/" className="transition hover:text-brand">
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-ink">{current}</span>
            </nav>
            <span className="eyebrow-pill mt-5">{eyebrow}</span>
            <h1 className="mt-4 max-w-3xl text-[34px] leading-[1.02] font-extrabold tracking-[-0.045em] text-ink md:text-[44px] xl:text-[52px]">
              {title}{" "}
              <span className="font-serif font-normal text-brand italic">{accent}</span>
            </h1>
            <p className="mt-4 max-w-2xl text-[13.5px] leading-relaxed text-ink-soft md:text-[15px]">{intro}</p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3.5 py-2 text-[10.5px] font-extrabold text-ink-soft backdrop-blur">
                <CalendarDays className="h-3.5 w-3.5 text-brand" />
                Last updated {updated}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3.5 py-2 text-[10.5px] font-extrabold text-ink-soft backdrop-blur">
                YokaMart Marketplace · Nigeria
              </span>
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start xl:gap-8">
          {/* Table of contents */}
          <aside className="rounded-[26px] border border-line bg-white p-5 lg:sticky lg:top-[100px]">
            <p className="text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">On this page</p>
            <nav className="mt-3.5 space-y-1" aria-label="On this page">
              {toc.map((item, index) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="group flex items-start gap-2.5 rounded-xl px-2.5 py-2 transition-colors duration-200 hover:bg-paper"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lilac text-[9.5px] font-extrabold text-brand-deep">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[12px] leading-snug font-extrabold text-ink transition-colors group-hover:text-brand">
                      {item.label}
                    </span>
                    {item.hint ? (
                      <span className="mt-0.5 block text-[10.5px] leading-snug font-medium text-muted">{item.hint}</span>
                    ) : null}
                  </span>
                </a>
              ))}
            </nav>
            <div className="mt-5 rounded-2xl bg-paper p-4">
              <p className="text-[11.5px] font-extrabold text-ink">Still have a question?</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                Our support team replies in under 2 hours, 7 days a week.
              </p>
              <Link
                href="/contact"
                className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-extrabold text-brand transition hover:text-brand-deep"
              >
                Contact support
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <Link
              href="/shop"
              className="mt-3 inline-flex w-full items-center justify-between gap-2 rounded-2xl border border-line px-4 py-3 text-[11px] font-extrabold text-ink transition hover:border-brand/30 hover:text-brand"
            >
              Continue shopping
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </aside>

          <div className="min-w-0 space-y-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

interface LegalSectionProps {
  id: string;
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  summary?: string;
  children: ReactNode;
}

export function LegalSection({ id, icon: Icon, eyebrow, title, summary, children }: LegalSectionProps) {
  return (
    <section id={id} className="scroll-mt-28 overflow-hidden rounded-[28px] border border-line bg-white">
      <header className="flex items-start gap-4 border-b border-line bg-paper/60 px-5 py-5 md:px-7 md:py-6">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
          <Icon className="h-[19px] w-[19px]" />
        </span>
        <div className="min-w-0">
          <p className="text-[9.5px] font-extrabold tracking-[0.16em] text-brand uppercase">{eyebrow}</p>
          <h2 className="mt-1 text-[22px] leading-tight font-extrabold tracking-[-0.03em] text-ink md:text-[26px]">
            {title}
          </h2>
          {summary ? <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-muted">{summary}</p> : null}
        </div>
      </header>
      <div className="space-y-5 px-5 py-6 md:px-7 md:py-7">{children}</div>
    </section>
  );
}

export function LegalBlock({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div>
      {title ? (
        <h3 className="text-[13.5px] font-extrabold tracking-[-0.01em] text-ink">{title}</h3>
      ) : null}
      <div className={title ? "mt-2 space-y-3" : "space-y-3"}>{children}</div>
    </div>
  );
}

export function LegalText({ children }: { children: ReactNode }) {
  return <p className="text-[12.5px] leading-relaxed text-ink-soft md:text-[13px]">{children}</p>;
}

export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="space-y-2">{children}</ul>;
}

export function LegalBullet({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-ink-soft md:text-[13px]">
      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </li>
  );
}

export function LegalNote({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[20px] border border-brand/12 bg-lilac/50 px-4 py-3.5 text-[12px] leading-relaxed text-ink-soft">
      {children}
    </div>
  );
}

export const legalLinkClass =
  "font-bold text-brand underline decoration-brand/30 underline-offset-2 transition hover:text-brand-deep hover:decoration-brand";
