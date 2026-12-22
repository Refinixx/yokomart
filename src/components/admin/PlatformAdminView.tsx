"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  ChartColumn,
  Check,
  CircleAlert,
  Flag,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { AdminCard, SectionHeading } from "@/components/admin/ui";
import { cn } from "@/lib/format";
import { currentTimeLabel, triggerEmail } from "@/lib/email-trigger";
import {
  accountBestPracticeChecks,
  accountComplianceScore,
  accountGuidelineChecks,
  accountPlanSummary,
  markStoreReviewed,
  useStoreRegistry,
  type StoreAccount,
  type ReviewStatus,
} from "@/lib/stores";

const REVIEW_STYLE: Record<ReviewStatus, string> = {
  approved: "bg-mint text-emerald-700",
  pending: "bg-butter/70 text-[#7a5b08]",
  flagged: "bg-rose text-rose-600",
};

const REVIEW_LABEL: Record<ReviewStatus, string> = {
  approved: "Approved",
  pending: "Pending review",
  flagged: "Flagged",
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "YS";
}

function joinedLabel(iso: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return iso;
  }
}

function scoreTone(score: number): string {
  if (score >= 85) return "text-emerald-700";
  if (score >= 60) return "text-[#b7791f]";
  return "text-rose-600";
}

function barTone(score: number): string {
  if (score >= 85) return "bg-emerald-500";
  if (score >= 60) return "bg-[#e7a63a]";
  return "bg-rose-500";
}

export default function PlatformAdminView() {
  const { pushToast } = useStore();
  const { accounts, activeId } = useStoreRegistry();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | ReviewStatus>("all");

  const stats = useMemo(() => {
    const live = accounts.filter((account) => Boolean(account.store.launchedAt)).length;
    const verified = accounts.filter((account) => account.verified).length;
    const scores = accounts.map(accountComplianceScore);
    const avg = scores.length > 0 ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : 0;
    const pending = accounts.filter((account) => account.reviewStatus !== "approved").length;
    return [
      { label: "Store owners", value: String(accounts.length), note: "Every registered seller", icon: Users, tone: "bg-lilac text-brand-deep" },
      { label: "Live storefronts", value: String(live), note: "Launched from the builder", icon: Store, tone: "bg-mint text-emerald-700" },
      { label: "Verified sellers", value: String(verified), note: "ID, email & phone passed", icon: BadgeCheck, tone: "bg-sky text-blue-700" },
      { label: "Avg. compliance", value: `${avg}%`, note: `${pending} awaiting review`, icon: ShieldCheck, tone: "bg-peach text-orange-700" },
    ];
  }, [accounts]);

  const guidelineFramework = useMemo(() => {
    const first = accounts[0];
    if (!first) return { guidelines: [], bestPractices: [] };
    const baseGuidelines = accountGuidelineChecks(first);
    return {
      guidelines: baseGuidelines.map((check) => ({
        label: check.label,
        copy: check.copy,
        passing: accounts.filter((account) => accountGuidelineChecks(account).some((item) => item.label === check.label && item.ok)).length,
      })),
      bestPractices: accountBestPracticeChecks(first).map((check) => ({
        label: check.label,
        copy: check.copy,
        passing: accounts.filter((account) => accountBestPracticeChecks(account).some((item) => item.label === check.label && item.ok)).length,
      })),
      total: accounts.length || 1,
    };
  }, [accounts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts.filter((account) => {
      if (filter !== "all" && account.reviewStatus !== filter) return false;
      if (!q) return true;
      return [account.owner.fullName, account.owner.email, account.store.name, account.store.handle, account.store.category]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [accounts, filter, query]);

  const review = (account: StoreAccount, status: ReviewStatus) => {
    markStoreReviewed(account.id, status);
    const origin = typeof window !== "undefined" ? window.location.origin : "https://yokamart.com";
    const firstName = account.owner.fullName.trim().split(/\s+/)[0] || "there";
    const sharedVars = {
      appUrl: origin,
      firstName,
      customerName: account.owner.fullName,
      email: account.owner.email,
      storeName: account.store.name,
      storeHandle: account.store.handle,
      storeCategory: account.store.category,
      workspaceUrl: `${origin}/admin?store=${account.id}`,
      storefrontUrl: `${origin}/store/${account.store.handle}`,
      time: currentTimeLabel(),
    };
    if (status === "approved") {
      triggerEmail("store_review_approved", account.owner.email, {
        toName: account.owner.fullName,
        storeId: account.id,
        vars: { ...sharedVars, reviewNote: `${account.store.name} now meets the YokaMart platform guidelines and best practices.` },
        source: "platform-review",
      });
    } else if (status === "flagged") {
      triggerEmail("store_review_flagged", account.owner.email, {
        toName: account.owner.fullName,
        storeId: account.id,
        vars: { ...sharedVars, flagNote: "Please review your store profile, product details and return policy, then contact the platform team for a re-review." },
        source: "platform-review",
      });
    } else {
      triggerEmail("store_application_received", account.owner.email, {
        toName: account.owner.fullName,
        storeId: account.id,
        vars: sharedVars,
        source: "platform-review",
      });
    }
    pushToast(
      status === "approved" ? "Store approved" : status === "flagged" ? "Store flagged" : "Review reset",
      status === "approved"
        ? `${account.store.name} now meets the platform guidelines and best practices.`
        : status === "flagged"
          ? `${account.store.name} is flagged for a follow-up review.`
          : `${account.store.name} moved back to pending review.`,
      status === "flagged" ? "info" : "success",
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="gradient-brand-soft relative overflow-hidden rounded-[30px] border border-white/80 p-5 md:p-7">
        <div className="pointer-events-none absolute -top-16 -right-12 h-52 w-52 rounded-full bg-white/50 blur-2xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="eyebrow-pill">Main owner &middot; Platform control</span>
            <h1 className="mt-2.5 text-[28px] leading-[1.03] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">
              Every seller.{" "}
              <span className="font-serif font-normal text-brand italic">Guidelines &amp; best practices.</span>
            </h1>
            <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-ink-soft/80">
              The main owner dashboard tracks every user who opens a Yoka Store, verifies their registration and reviews how
              each store follows community guidelines and best practices.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/analytics?tab=platform"
              className="btn-solid inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[10.5px] font-extrabold text-white transition hover:brightness-105"
            >
              <ChartColumn className="h-3.5 w-3.5" /> Platform analytics
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/85 px-3.5 py-2 text-[10.5px] font-extrabold text-ink-soft">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Platform controller
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/85 px-3.5 py-2 text-[10.5px] font-extrabold text-ink-soft">
              <Users className="h-3.5 w-3.5 text-brand" /> {accounts.length} store owners
            </span>
          </div>
        </div>
      </section>

      {/* KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="rounded-[22px] border border-line bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", stat.tone)}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-[22px] leading-none font-extrabold tracking-[-0.03em] text-ink">{stat.value}</span>
              </div>
              <p className="mt-3 text-[11px] font-extrabold text-ink">{stat.label}</p>
              <p className="mt-0.5 text-[10px] font-medium text-muted">{stat.note}</p>
            </div>
          );
        })}
      </div>

      {/* Guidelines & best practices framework */}
      <div className="grid gap-4 xl:grid-cols-2">
        <AdminCard>
          <SectionHeading title="Community guidelines" subtitle="Every store owner accepts these rules at registration; compliance is tracked per store." action={<span className="rounded-full bg-mint px-3 py-1.5 text-[10px] font-extrabold text-emerald-700">Tracked</span>} />
          <div className="mt-4 space-y-2">
            {guidelineFramework.guidelines.map((item) => (
              <div key={item.label} className="flex items-center gap-3 rounded-2xl border border-line bg-paper/40 px-3.5 py-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mint text-emerald-700">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-extrabold text-ink">{item.label}</p>
                  <p className="mt-0.5 text-[10px] font-medium text-muted">{item.copy}</p>
                </div>
                <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[9.5px] font-extrabold text-ink-soft">
                  {item.passing}/{guidelineFramework.total} stores
                </span>
              </div>
            ))}
          </div>
        </AdminCard>
        <AdminCard>
          <SectionHeading title="Best practices" subtitle="Launch-readiness checklist reviewed by the platform owner for each store." action={<span className="rounded-full bg-lilac px-3 py-1.5 text-[10px] font-extrabold text-brand-deep">Review guide</span>} />
          <div className="mt-4 space-y-2">
            {guidelineFramework.bestPractices.map((item) => (
              <div key={item.label} className="flex items-center gap-3 rounded-2xl border border-line bg-paper/40 px-3.5 py-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lilac text-brand-deep">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-extrabold text-ink">{item.label}</p>
                  <p className="mt-0.5 text-[10px] font-medium text-muted">{item.copy}</p>
                </div>
                <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[9.5px] font-extrabold text-ink-soft">
                  {item.passing}/{guidelineFramework.total} stores
                </span>
              </div>
            ))}
          </div>
        </AdminCard>
      </div>

      {/* Registered store owners */}
      <AdminCard>
        <SectionHeading
          title="Store owners & workspaces"
          subtitle="Open any seller's unique store admin dashboard, review compliance and manage platform status."
          action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search owners, stores..."
                aria-label="Search store owners"
                className="field !h-9 !w-[210px] !rounded-full !py-1.5 !pl-8 text-[11.5px]"
              />
            </div>
            <div className="inline-flex rounded-full border border-line bg-paper/60 p-0.5" role="group" aria-label="Review status filter">
              {([
                { id: "all" as const, label: "All" },
                { id: "approved" as const, label: "Approved" },
                { id: "pending" as const, label: "Pending" },
                { id: "flagged" as const, label: "Flagged" },
              ]).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  aria-pressed={filter === item.id}
                  className={cn(
                    "rounded-full px-3 py-1 text-[10px] font-extrabold transition-colors duration-200",
                    filter === item.id ? "bg-ink text-white" : "text-muted hover:text-ink",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          }
        />
        {filtered.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-paper/40 px-4 py-10 text-center text-[11.5px] font-semibold text-muted">
            No store owners match this view yet. New registrations from the profile appear here instantly.
          </p>
        ) : (
          <div className="space-y-3">
            {filtered.map((account) => {
              const score = accountComplianceScore(account);
              const guidelineChecks = accountGuidelineChecks(account);
              const bestChecks = accountBestPracticeChecks(account);
              const guidelinePassed = guidelineChecks.filter((item) => item.ok).length;
              const bestPassed = bestChecks.filter((item) => item.ok).length;
              const plan = accountPlanSummary(account);
              const isActive = account.id === activeId;
              return (
                <article key={account.id} className={cn("rounded-[24px] border p-4 transition-colors", isActive ? "border-brand/40 bg-lilac/20" : "border-line bg-white")}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink text-[12px] font-extrabold text-white">
                        {initials(account.owner.fullName)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13px] font-extrabold text-ink">{account.store.name}</p>
                          {isActive ? <span className="rounded-full bg-brand px-2 py-0.5 text-[8.5px] font-extrabold tracking-[0.06em] text-white uppercase">Viewing</span> : null}
                          <span className={cn("rounded-full px-2 py-0.5 text-[8.5px] font-extrabold tracking-[0.06em] uppercase", account.role === "owner" ? "bg-ink text-white" : "bg-paper text-ink-soft")}>
                            {account.role === "owner" ? "Main administrator" : "Store owner"}
                          </span>
                          <span className={cn("rounded-full px-2.5 py-0.5 text-[9px] font-extrabold", REVIEW_STYLE[account.reviewStatus])}>{REVIEW_LABEL[account.reviewStatus]}</span>
                        </div>
                        <p className="mt-0.5 text-[10.5px] font-semibold text-muted">
                          yokamart.com/store/{account.store.handle} &middot; {account.store.category} &middot; joined {joinedLabel(account.registeredAt)}
                        </p>
                        <p className="mt-1 text-[11px] font-bold text-ink-soft">
                          {account.owner.fullName} &middot; {account.owner.email} &middot; {account.owner.phone}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-[9.5px] font-extrabold text-emerald-700">
                            <BadgeCheck className="h-3 w-3" /> {account.verified ? "Verified seller" : "Verification pending"}
                          </span>
                          <span className="rounded-full bg-paper px-2.5 py-1 text-[9.5px] font-extrabold text-ink-soft">{plan.planName} &middot; {plan.priceLabel}</span>
                          <span className="rounded-full bg-paper px-2.5 py-1 text-[9.5px] font-extrabold text-ink-soft">{account.store.products.length} products</span>
                          <span className="rounded-full bg-paper px-2.5 py-1 text-[9.5px] font-extrabold text-ink-soft">
                            {account.store.launchedAt ? "Storefront live" : "Setup in builder"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex w-full flex-col items-stretch gap-2 sm:w-[230px]">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold">
                          <span className="text-muted">Compliance score</span>
                          <span className={scoreTone(score)}>{score}%</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper">
                          <span className={cn("block h-full rounded-full", barTone(score))} style={{ width: `${score}%` }} />
                        </div>
                        <p className="mt-1.5 text-[9.5px] font-semibold text-muted">
                          Guidelines {guidelinePassed}/{guidelineChecks.length} &middot; Best practices {bestPassed}/{bestChecks.length}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin?store=${encodeURIComponent(account.id)}&from=platform`}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[10px] font-extrabold text-white transition hover:bg-brand"
                        >
                          Open dashboard
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                        {account.reviewStatus !== "approved" ? (
                          <button
                            type="button"
                            onClick={() => review(account, "approved")}
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-mint px-3 py-2 text-[10px] font-extrabold text-emerald-700 transition hover:brightness-95"
                          >
                            <Check className="h-3 w-3" strokeWidth={3} /> Approve
                          </button>
                        ) : null}
                        {account.reviewStatus !== "flagged" ? (
                          <button
                            type="button"
                            onClick={() => review(account, "flagged")}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-2 text-[10px] font-extrabold text-ink-soft transition hover:border-rose-200 hover:text-rose-600"
                          >
                            <Flag className="h-3 w-3" /> Flag
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => review(account, "pending")}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-2 text-[10px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand"
                          >
                            <CircleAlert className="h-3 w-3" /> Re-review
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <details className="group mt-3 rounded-2xl border border-line bg-paper/40 px-3.5 py-2.5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[10.5px] font-extrabold text-ink-soft">
                      <span>Guideline &amp; best-practice checks for {account.store.name}</span>
                      <span className="text-muted transition group-open:rotate-180">&#9662;</span>
                    </summary>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <div>
                        <p className="text-[9px] font-extrabold tracking-[0.12em] text-muted uppercase">Community guidelines</p>
                        <ul className="mt-1.5 space-y-1">
                          {guidelineChecks.map((check) => (
                            <li key={check.label} className="flex items-center gap-2 text-[10.5px] font-semibold">
                              <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-full", check.ok ? "bg-emerald-500 text-white" : "border border-line bg-white text-transparent")}>
                                <Check className="h-2.5 w-2.5" strokeWidth={3.4} />
                              </span>
                              <span className={check.ok ? "text-ink" : "text-muted"}>{check.label}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-[9px] font-extrabold tracking-[0.12em] text-muted uppercase">Best practices</p>
                        <ul className="mt-1.5 space-y-1">
                          {bestChecks.map((check) => (
                            <li key={check.label} className="flex items-center gap-2 text-[10.5px] font-semibold">
                              <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-full", check.ok ? "bg-emerald-500 text-white" : "border border-line bg-white text-transparent")}>
                                <Check className="h-2.5 w-2.5" strokeWidth={3.4} />
                              </span>
                              <span className={check.ok ? "text-ink" : "text-muted"}>{check.label}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </details>
                </article>
              );
            })}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
