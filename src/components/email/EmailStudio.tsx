"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Eye,
  LoaderCircle,
  Mail,
  Monitor,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
} from "lucide-react";
import Logo from "@/components/brand/Logo";
import type { EmailPreview } from "@/lib/email/templates";
import { EMAIL_CATEGORIES, type EmailCategory } from "@/lib/email/types";
import { cn } from "@/lib/format";

interface OutboxMessage {
  id: string;
  templateId: string;
  templateName: string;
  category: EmailCategory;
  subject: string;
  previewText: string;
  to: string;
  toName?: string;
  storeId?: string;
  status: "sent" | "queued" | "demo" | "failed";
  provider: string;
  createdAt: number;
  error?: string;
}

type CategoryFilter = "All" | EmailCategory;

const STATUS_STYLE: Record<OutboxMessage["status"], string> = {
  sent: "bg-mint text-emerald-700",
  queued: "bg-sky text-blue-700",
  demo: "bg-lilac text-brand-deep",
  failed: "bg-rose text-rose-600",
};

const STATUS_LABEL: Record<OutboxMessage["status"], string> = {
  sent: "Sent",
  queued: "Queued",
  demo: "Demo",
  failed: "Failed",
};

function localizePreviewHtml(html: string, origin = ""): string {
  return html.replace(
    /src="https?:\/\/[^"]+\/logo\/(yokomart-wordmark(?:-white)?\.png)"/g,
    `src="${origin}/logo/$1"`,
  );
}

function timeAgo(timestamp: number): string {
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function EmailStudio({ previews, mode = "public" }: { previews: EmailPreview[]; mode?: "public" | "admin" }) {
  const [selectedId, setSelectedId] = useState(previews[0]?.id ?? "customer_welcome");
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [query, setQuery] = useState("");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [testEmail, setTestEmail] = useState("alex.morgan@example.com");
  const [sending, setSending] = useState(false);
  const [sendStatus, setSendStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [outbox, setOutbox] = useState<OutboxMessage[]>([]);
  const [outboxTotal, setOutboxTotal] = useState(0);
  const [outboxLoading, setOutboxLoading] = useState(false);

  const selected = useMemo(
    () => previews.find((item) => item.id === selectedId) ?? previews[0],
    [previews, selectedId],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return previews.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (!q) return true;
      return `${item.name} ${item.subject} ${item.description} ${item.trigger} ${item.category}`.toLowerCase().includes(q);
    });
  }, [previews, category, query]);

  const loadOutbox = useCallback(async () => {
    if (mode !== "admin") return;
    setOutboxLoading(true);
    try {
      const response = await fetch("/api/emails/outbox?limit=40", { cache: "no-store" });
      const json = await response.json();
      if (json.ok) {
        setOutbox(json.messages ?? []);
        setOutboxTotal(json.total ?? 0);
      }
    } catch {
      // outbox is demo-only; preview remains usable
    } finally {
      setOutboxLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- outbox hydrates from the local API after mount
    if (mode === "admin") void loadOutbox();
  }, [mode, loadOutbox]);

  const copyHtml = async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.html);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be blocked; ignore.
    }
  };

  const openFullPreview = () => {
    if (!selected) return;
    const html = localizePreviewHtml(selected.html, window.location.origin);
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  const sendTest = async () => {
    if (!selected || sending) return;
    const to = testEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      setSendStatus({ tone: "error", text: "Enter a valid recipient email address." });
      return;
    }
    setSending(true);
    setSendStatus(null);
    try {
      const response = await fetch("/api/emails/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: selected.id,
          to,
          toName: "Alex Morgan",
          storeId: "store_main",
          source: "email-studio",
        }),
      });
      const json = await response.json();
      if (json.ok) {
        setSendStatus({ tone: "ok", text: `Sent "${selected.name}" to ${to} (${json.message?.status ?? "demo"}).` });
        void loadOutbox();
      } else {
        setSendStatus({ tone: "error", text: json.error || "Could not send the test email." });
      }
    } catch {
      setSendStatus({ tone: "error", text: "Network error while sending. Is the server running?" });
    } finally {
      setSending(false);
    }
  };

  const clearOutbox = async () => {
    try {
      await fetch("/api/emails/outbox", { method: "DELETE" });
      await loadOutbox();
    } catch {
      // ignore
    }
  };

  if (!selected) return null;

  const stats = [
    { label: "Templates", value: String(previews.length) },
    { label: "Categories", value: String(EMAIL_CATEGORIES.length) },
    { label: "Header + footer", value: "Original logo" },
    { label: "Provider", value: "Resend-ready" },
  ];

  return (
    <div className={cn(mode === "public" ? "min-h-screen bg-paper px-3 py-4 text-ink sm:px-5 sm:py-6 lg:px-8" : "space-y-5")}>
      {mode === "public" ? (
        <header className="mx-auto mb-4 flex w-full max-w-[1420px] items-center justify-between gap-3 px-1 sm:mb-5">
          <Logo className="h-7" priority />
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[10.5px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand"
            >
              Back to storefront
            </Link>
            <Link
              href="/admin/emails"
              className="hidden h-9 items-center gap-1.5 rounded-full bg-brand px-3.5 text-[10.5px] font-extrabold text-white transition-colors duration-200 hover:bg-brand-deep sm:inline-flex"
            >
              Admin email studio <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>
      ) : null}

      <div className={cn(mode === "public" && "mx-auto w-full max-w-[1420px]")}>
        {/* Header card */}
        <section className="relative overflow-hidden rounded-[30px] border border-line/70 bg-white p-5 md:p-7">
          <div className="pointer-events-none absolute -top-20 -right-12 h-56 w-56 rounded-full bg-[var(--ui-lilac)] opacity-70 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl">
              <span className="eyebrow-pill">
                <Sparkles className="h-3 w-3" /> YokaMart email system
              </span>
              <h1 className="mt-3 text-[30px] leading-[1.03] font-extrabold tracking-[-0.045em] text-ink md:text-[38px]">
                Every email, <span className="font-serif font-normal text-brand italic">ready to send.</span>
              </h1>
              <p className="mt-2.5 max-w-xl text-[12.5px] leading-relaxed font-medium text-ink-soft/80">
                {previews.length} premium templates covering account security, seller onboarding, orders, payments, returns,
                marketing and support &mdash; each with a premium YokaMart header, footer, preferences and unsubscribe links.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {stats.map((stat) => (
                  <span key={stat.label} className="inline-flex items-center gap-2 rounded-full border border-line bg-paper/60 px-3 py-1.5 text-[10px] font-extrabold text-ink-soft">
                    <span className="text-muted">{stat.label}</span> {stat.value}
                  </span>
                ))}
              </div>
            </div>
            {mode === "public" ? (
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/15 bg-mint px-3 py-1.5 text-[10px] font-extrabold text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> Transactional + marketing
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper/60 px-3 py-1.5 text-[10px] font-extrabold text-ink-soft">
                  <Eye className="h-3.5 w-3.5 text-brand" /> {previews.length} live previews
                </span>
              </div>
            ) : null}
          </div>
        </section>

        <div className="mt-5 grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[330px_minmax(0,1fr)]">
          {/* Sidebar */}
          <aside className="min-w-0 space-y-3 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-[24px] border border-line bg-white p-3.5">
              <label className="relative block">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search all emails…"
                  aria-label="Search emails"
                  className="h-10 w-full rounded-xl border border-line bg-paper/50 pr-3 pl-9 text-[11.5px] font-semibold text-ink outline-none transition placeholder:text-muted/70 focus:border-brand/50 focus:bg-white"
                />
              </label>
              <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
                {(["All", ...EMAIL_CATEGORIES] as CategoryFilter[]).map((item) => {
                  const active = category === item;
                  const count = item === "All" ? previews.length : previews.filter((email) => email.category === item).length;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-extrabold transition-colors duration-200",
                        active ? "bg-brand text-white" : "border border-line bg-white text-ink-soft hover:border-brand/30 hover:text-brand",
                      )}
                    >
                      {item === "All" ? "All" : item.split(" ")[0]}
                      <span className={cn("rounded-full px-1.5 py-0.5 text-[9px]", active ? "bg-white/20 text-white" : "bg-paper text-muted")}>{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="max-h-[690px] overflow-y-auto rounded-[24px] border border-line bg-white p-2" data-lenis-prevent>
              {filtered.length === 0 ? (
                <p className="px-3 py-8 text-center text-[11px] font-medium text-muted">No emails match your search.</p>
              ) : (
                <div className="space-y-0.5">
                  {filtered.map((email) => {
                    const active = email.id === selected.id;
                    return (
                      <button
                        key={email.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(email.id);
                          setSendStatus(null);
                        }}
                        className={cn(
                          "flex w-full items-start gap-2.5 rounded-[16px] px-3 py-2.5 text-left transition-colors duration-200",
                          active ? "bg-lilac/70 text-brand-deep" : "text-ink-soft hover:bg-paper",
                        )}
                      >
                        <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl", active ? "bg-brand text-white" : "bg-paper text-brand-deep")}>
                          <Mail className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-[11.5px] font-extrabold">{email.name}</span>
                            <ChevronRight className={cn("h-3.5 w-3.5 shrink-0 transition-transform", active ? "translate-x-0.5 text-brand" : "text-muted/50")} />
                          </span>
                          <span className="mt-0.5 block truncate text-[9.5px] font-medium text-muted">{email.category}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>

          {/* Preview */}
          <section className="min-w-0 rounded-[26px] border border-line bg-white p-4 md:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[18px] leading-tight font-extrabold tracking-[-0.03em] text-ink md:text-[21px]">{selected.name}</h2>
                  <span className="rounded-full bg-paper px-2.5 py-1 text-[8.5px] font-extrabold tracking-[0.06em] text-ink-soft uppercase">{selected.category}</span>
                  <span className={cn("rounded-full px-2.5 py-1 text-[8.5px] font-extrabold tracking-[0.06em] uppercase", selected.transactional ? "bg-mint text-emerald-700" : "bg-butter/60 text-[#6f5300]")}>
                    {selected.transactional ? "Transactional" : "Marketing"}
                  </span>
                </div>
                <p className="mt-1.5 max-w-2xl text-[11.5px] leading-relaxed font-medium text-muted">{selected.description}</p>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-semibold text-muted">
                  <span><span className="font-extrabold text-ink">Subject:</span> {selected.subject}</span>
                  <span><span className="font-extrabold text-ink">Trigger:</span> {selected.trigger}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <div className="inline-flex rounded-xl border border-line bg-paper p-1" role="group" aria-label="Preview device">
                  <button
                    type="button"
                    onClick={() => setDevice("desktop")}
                    aria-pressed={device === "desktop"}
                    className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[10px] font-extrabold transition-colors", device === "desktop" ? "bg-white text-ink" : "text-muted hover:text-ink")}
                  >
                    <Monitor className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDevice("mobile")}
                    aria-pressed={device === "mobile"}
                    className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[10px] font-extrabold transition-colors", device === "mobile" ? "bg-white text-ink" : "text-muted hover:text-ink")}
                  >
                    <Smartphone className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Mobile</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Test + actions */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <label className="relative min-w-[200px] flex-1">
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  type="email"
                  value={testEmail}
                  onChange={(event) => setTestEmail(event.target.value)}
                  placeholder="Send test to…"
                  aria-label="Test recipient email"
                  className="h-10 w-full rounded-xl border border-line bg-paper/40 pr-3 pl-9 text-[11.5px] font-semibold text-ink outline-none transition placeholder:text-muted/70 focus:border-brand/50 focus:bg-white"
                />
              </label>
              <button
                type="button"
                onClick={() => void sendTest()}
                disabled={sending}
                className="btn-solid inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-[11px] font-extrabold text-white transition hover:brightness-105 disabled:opacity-70"
              >
                {sending ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Send test
              </button>
              <button
                type="button"
                onClick={() => void copyHtml()}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-[11px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy HTML"}
              </button>
              <button
                type="button"
                onClick={openFullPreview}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-[11px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand"
              >
                <ArrowUpRight className="h-3.5 w-3.5" /> Full screen
              </button>
            </div>
            {sendStatus ? (
              <p className={cn("mt-2.5 rounded-xl px-3.5 py-2.5 text-[10.5px] font-bold", sendStatus.tone === "ok" ? "bg-mint text-emerald-700" : "bg-rose text-rose-600")}>
                {sendStatus.text}
              </p>
            ) : null}

            {/* Email preview frame */}
            <div className="mt-4 rounded-[22px] border border-line bg-[#eef4f0] p-3">
              <div className="mb-2.5 flex items-center gap-2 rounded-xl border border-line/80 bg-white/85 px-3 py-2">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
                <span className="min-w-0 flex-1 truncate text-[9.5px] font-bold text-muted">
                  {selected.previewText}
                </span>
                <span className="hidden shrink-0 rounded-full bg-paper px-2 py-0.5 text-[8.5px] font-extrabold text-ink-soft uppercase sm:inline">
                  {device === "mobile" ? "390px" : "Desktop"}
                </span>
              </div>
              <div className={cn("mx-auto transition-all duration-300", device === "mobile" ? "max-w-[390px]" : "max-w-full")}>
                <iframe
                  key={`${selected.id}-${device}`}
                  title={`${selected.name} email preview`}
                  srcDoc={localizePreviewHtml(selected.html)}
                  sandbox=""
                  className={cn("w-full rounded-[16px] border border-line bg-white", device === "mobile" ? "h-[720px]" : "h-[760px]")}
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] font-medium text-muted">
              <span><span className="font-extrabold text-ink">When it sends:</span> {selected.when}</span>
              <span className="font-mono text-[9px]">template id: {selected.id}</span>
            </div>
          </section>
        </div>

        {/* Outbox (admin mode only) */}
        {mode === "admin" ? (
          <section className="mt-5 rounded-[26px] border border-line bg-white p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[17px] font-extrabold tracking-[-0.02em] text-ink">Email outbox</h2>
                  <span className="rounded-full bg-lilac px-2.5 py-1 text-[9px] font-extrabold text-brand-deep">{outboxTotal} records</span>
                </div>
                <p className="mt-1 text-[11px] font-medium text-muted">
                  Latest triggered emails from signups, logins, orders, payments, seller onboarding and store updates.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadOutbox()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[10.5px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand"
                >
                  <RefreshCw className={cn("h-3.5 w-3.5", outboxLoading && "animate-spin")} /> Refresh
                </button>
                <button
                  type="button"
                  onClick={() => void clearOutbox()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[10.5px] font-extrabold text-ink-soft transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear outbox
                </button>
              </div>
            </div>
            {outbox.length === 0 ? (
              <p className="py-10 text-center text-[11.5px] font-medium text-muted">No emails sent yet in this session. Trigger a flow or send a test above.</p>
            ) : (
              <div className="mt-2 divide-y divide-line">
                {outbox.map((message) => (
                  <div key={message.id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lilac text-brand-deep">
                      <Mail className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-extrabold text-ink">{message.subject}</p>
                      <p className="mt-0.5 truncate text-[10px] font-medium text-muted">
                        {message.templateName} &rarr; {message.to}
                        {message.toName ? ` (${message.toName})` : ""} &middot; {timeAgo(message.createdAt)}
                      </p>
                    </div>
                    <span className="hidden rounded-full bg-paper px-2.5 py-1 text-[9px] font-extrabold text-ink-soft sm:inline">{message.provider}</span>
                    <span className={cn("rounded-full px-2.5 py-1 text-[9px] font-extrabold tracking-[0.04em] uppercase", STATUS_STYLE[message.status] ?? STATUS_STYLE.demo)}>
                      {STATUS_LABEL[message.status] ?? message.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}
