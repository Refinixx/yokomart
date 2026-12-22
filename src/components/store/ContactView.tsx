"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Headphones,
  LoaderCircle,
  Mail,
  MapPin,
  Package,
  Phone,
  Send,
  Sparkles,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { useSettings } from "@/lib/settings";
import { cn } from "@/lib/format";
import { currentTimeLabel, triggerEmail } from "@/lib/email-trigger";
import { getActiveStoreAccount } from "@/lib/stores";

const TOPICS = [
  "Order support",
  "Product question",
  "Returns & exchanges",
  "Yoka Club & offers",
  "Partnerships & press",
  "Something else",
];

const FAQS = [
  {
    question: "Where is my order?",
    answer:
      "You'll get tracking by email the moment your parcel leaves our Brooklyn studio. You can also see live delivery updates, full order history and reorder in a tap from your Orders page.",
  },
  {
    question: "How fast is delivery, and what does it cost?",
    answer:
      "Delivery fees depend on your state's INEC zone and are set by the store — standard and express fees are shown at checkout, and pickup at our Lagos hub is free.",
  },
  {
    question: "What is your returns policy?",
    answer:
      "You have 30 days from delivery to return anything in its original condition, and returns are always free. Refunds land back on your original payment method within 5 business days of your parcel reaching us.",
  },
  {
    question: "Do you have a physical store?",
    answer:
      "We're online-first, with a small pickup studio at 214 Maple Street, Brooklyn, NY 11201. You can collect orders, try a few favourites and say hi — open Monday to Saturday, 10am–6pm ET.",
  },
  {
    question: "How do promo codes work?",
    answer:
      "Add your code in the bag or at checkout. New here? WELCOME15 takes 15% off your first order, and YOKA10 takes 10% off any order. One code per order, and the discount applies before delivery.",
  },
  {
    question: "Can I connect Shopify or WooCommerce?",
    answer:
      "Yes. YokaMart runs on its own native commerce engine — Yoka Store. More sales channels, like Shopify and WooCommerce, are planned as future features and are not available yet.",
  },
];

const CHANNELS = [
  {
    icon: Headphones,
    tone: "bg-lilac text-brand-deep",
    title: "Live chat",
    detail: "Fastest way to reach us — average reply under 2 minutes.",
    meta: "Open 7 days · 8am–10pm ET",
    action: { label: "Start a chat", kind: "chat" as const },
  },
  {
    icon: Mail,
    tone: "bg-sky text-blue-700",
    title: "Email us",
    detail: "hello@yokomart.com",
    meta: "We reply within 2 hours, 7 days a week.",
    action: { label: "Compose email", kind: "link" as const, href: "mailto:hello@yokomart.com" },
  },
  {
    icon: Phone,
    tone: "bg-mint text-emerald-700",
    title: "Call us",
    detail: "+1 (718) 555-0142",
    meta: "Monday–Sunday · 8am–10pm ET",
    action: { label: "Call now", kind: "link" as const, href: "tel:+17185550142" },
  },
  {
    icon: MapPin,
    tone: "bg-peach text-orange-600",
    title: "Visit the studio",
    detail: "214 Maple Street, Brooklyn, NY 11201",
    meta: "Mon–Sat · 10am–6pm ET",
    action: {
      label: "Get directions",
      kind: "link" as const,
      href: "https://maps.google.com/?q=214+Maple+Street+Brooklyn+NY+11201",
      external: true,
    },
  },
];

interface ContactForm {
  name: string;
  email: string;
  topic: string;
  orderNumber: string;
  message: string;
}

const EMPTY_FORM: ContactForm = {
  name: "",
  email: "",
  topic: "Order support",
  orderNumber: "",
  message: "",
};

export default function ContactView() {
  const { pushToast } = useStore();
  const settings = useSettings();
  const store = settings.store;
  const timezone = store.timezone || "Africa/Lagos (WAT)";
  const channels: (typeof CHANNELS)[number][] = [
    { ...CHANNELS[0], meta: `Open 7 days · 8am–10pm ${timezone}` },
    {
      ...CHANNELS[1],
      detail: store.email,
      action: { label: "Compose email", kind: "link", href: `mailto:${store.email}` },
    },
    {
      ...CHANNELS[2],
      detail: store.phone,
      meta: `Monday–Sunday · 8am–10pm ${timezone}`,
      action: { label: "Call now", kind: "link", href: `tel:${store.phone.replace(/[^\d+]/g, "")}` },
    },
    {
      ...CHANNELS[3],
      detail: store.address,
      meta: `Mon–Sat · 10am–6pm ${timezone}`,
      action: {
        label: "Get directions",
        kind: "link",
        href: `https://maps.google.com/?q=${encodeURIComponent(store.address)}`,
        external: true,
      },
    },
  ];
  const [form, setForm] = useState<ContactForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<{ id: string; name: string; email: string; topic: string } | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const update = (key: keyof ContactForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Tell us your name so we know who we're replying to.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Enter a valid email address.";
    if (!form.topic) next.topic = "Pick a topic.";
    if (form.message.trim().length < 10) next.message = "Add a little more detail (at least 10 characters).";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const snapshot = {
      id: `YM-HELP-${4820 + Math.floor(Math.random() * 90)}`,
      name: form.name.trim().split(" ")[0],
      email: form.email.trim(),
      topic: form.topic,
    };
    const messageBody = form.message.trim();
    setSending(true);
    timer.current = window.setTimeout(() => {
      setSending(false);
      setSent(snapshot);
      setForm(EMPTY_FORM);
      const origin = window.location.origin;
      const ticketTime = currentTimeLabel();
      const account = getActiveStoreAccount();
      const supportInbox = account?.store.supportEmail || account?.owner.email || store.email || "hello@yokamart.com";
      triggerEmail("contact_confirmation", snapshot.email, {
        toName: form.name.trim(),
        vars: {
          firstName: snapshot.name,
          customerName: form.name.trim(),
          email: snapshot.email,
          ticketId: snapshot.id,
          ticketTopic: snapshot.topic,
          ticketSubject: snapshot.topic,
          ticketMessage: messageBody,
          time: ticketTime,
          appUrl: origin,
        },
        source: "contact-form",
      });
      triggerEmail("support_request_alert", supportInbox, {
        toName: "Support team",
        vars: {
          appUrl: origin,
          storeName: account?.store.name || store.name,
          customerName: form.name.trim(),
          customerEmail: snapshot.email,
          email: supportInbox,
          ticketId: snapshot.id,
          ticketTopic: snapshot.topic,
          ticketSubject: snapshot.topic,
          ticketMessage: messageBody,
          time: ticketTime,
        },
        source: "contact-form-alert",
      });
      pushToast("Message sent", `Reference ${snapshot.id} · we'll reply within 2 hours.`, "success");
    }, 1000);
  };

  const channelAction = (channel: (typeof CHANNELS)[number]) => {
    if (channel.action.kind === "chat") {
      pushToast("Chat is opening", "A specialist will be with you in under 2 minutes (demo).", "info");
    }
  };

  return (
    <div className="px-4 pt-5 pb-4 md:px-6 md:pt-7 xl:px-8">
      {/* Hero */}
      <section className="gradient-brand-soft relative overflow-hidden rounded-[32px] border border-white/80 p-6 md:p-9">
        <div className="absolute -top-16 -right-10 h-52 w-52 rounded-full border border-brand/10" />
        <div className="absolute top-8 right-28 h-28 w-28 rounded-full bg-white/50 blur-2xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <nav className="flex items-center gap-1.5 text-[11px] font-bold text-muted" aria-label="Breadcrumb">
              <Link href="/" className="transition hover:text-brand">
                Home
              </Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-ink">Contact us</span>
            </nav>
            <span className="eyebrow-pill mt-4">Support · average reply under 2 hours</span>
            <h1 className="mt-3 text-[32px] leading-[1.02] font-extrabold tracking-[-0.045em] text-ink md:text-[42px]">
              Say hello.{" "}
              <span className="font-serif font-normal text-brand italic">We actually reply.</span>
            </h1>
            <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-ink-soft md:text-sm">
              Questions about an order, a product or a partnership? Our Brooklyn team is here 7 days a week —
              real people, no phone trees, no copy-paste answers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/orders"
              className="inline-flex items-center gap-2 rounded-full border border-white bg-white/80 px-4 py-2.5 text-xs font-bold text-ink shadow-sm backdrop-blur transition hover:border-brand/30 hover:text-brand"
            >
              <Package className="h-3.5 w-3.5 text-brand" />
              Track an order
            </Link>
            <a
              href="#faq"
              className="inline-flex items-center gap-2 rounded-full border border-white bg-white/80 px-4 py-2.5 text-xs font-bold text-ink shadow-sm backdrop-blur transition hover:border-brand/30 hover:text-brand"
            >
              <Sparkles className="h-3.5 w-3.5 text-brand" />
              Quick answers
            </a>
          </div>
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-start">
        {/* Form card */}
        <div className="rounded-[28px] border border-line bg-white p-5 shadow-[0_22px_50px_-42px_rgba(30,20,90,0.45)] md:p-7">
          {sent ? (
            <div className="animate-rise-in flex flex-col items-center py-8 text-center md:py-12">
              <span className="gradient-brand flex h-16 w-16 items-center justify-center rounded-[22px] text-white shadow-[0_20px_36px_-16px_rgba(70,60,230,0.85)]">
                <Check className="h-7 w-7" strokeWidth={3} />
              </span>
            <p className="mt-5 text-[10.5px] font-extrabold tracking-[0.16em] text-brand uppercase">Message sent</p>
              <h2 className="mt-2 text-[26px] leading-[1.05] font-extrabold tracking-[-0.035em] text-ink md:text-[32px]">
                Thanks, {sent.name}.{" "}
                <span className="font-serif font-normal text-brand italic">We&apos;re on it.</span>
              </h2>
              <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted">
                We&apos;ve received your note about <span className="font-bold text-ink">{sent.topic.toLowerCase()}</span>{" "}
                and sent a confirmation to <span className="font-bold text-ink">{sent.email}</span>. A real human
                will reply within 2 hours — usually much sooner.
              </p>
              <div className="mt-5 flex items-center gap-3 rounded-2xl border border-line bg-paper px-4 py-3">
                <span className="text-[10px] font-extrabold tracking-[0.12em] text-muted uppercase">Reference</span>
                <span className="text-sm font-extrabold text-ink">{sent.id}</span>
              </div>
              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setSent(null)}
                  className="btn-solid inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xs font-extrabold text-white shadow-[0_14px_26px_-14px_rgba(70,60,230,0.9)] transition hover:brightness-105"
                >
                  <Send className="h-4 w-4" />
                  Send another message
                </button>
                <Link
                  href="/orders"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-line px-5 py-3 text-xs font-bold text-ink transition hover:border-brand/30 hover:text-brand"
                >
                  Track an order
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold tracking-[-0.02em] text-ink md:text-xl">Send us a message</h2>
                  <p className="mt-1 text-xs text-muted">Fill this in and we&apos;ll take it from there.</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1.5 text-[10.5px] font-extrabold text-emerald-800">
                  <Clock className="h-3 w-3" />
                  Replies within 2 hours
                </span>
              </div>

              <form onSubmit={submit} className="mt-5" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    <span className="field-label">Your name</span>
                    <input
                      value={form.name}
                      onChange={(event) => update("name", event.target.value)}
                      placeholder="Alex Morgan"
                      autoComplete="name"
                      className={cn("field", errors.name && "!border-rose-300 !bg-rose-50/40")}
                    />
                    {errors.name ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.name}</span> : null}
                  </label>

                  <label>
                    <span className="field-label">Email address</span>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(event) => update("email", event.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className={cn("field", errors.email && "!border-rose-300 !bg-rose-50/40")}
                    />
                    {errors.email ? <span className="mt-1 block text-[11px] font-semibold text-rose-500">{errors.email}</span> : null}
                  </label>

                  <label>
                    <span className="field-label">What can we help with?</span>
                    <select
                      value={form.topic}
                      onChange={(event) => update("topic", event.target.value)}
                      className="field"
                    >
                      {TOPICS.map((topic) => (
                        <option key={topic} value={topic}>
                          {topic}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span className="field-label">
                      Order number <span className="font-medium text-muted">(optional)</span>
                    </span>
                    <input
                      value={form.orderNumber}
                      onChange={(event) => update("orderNumber", event.target.value)}
                      placeholder="YM-48213"
                      className="field"
                    />
                  </label>

                  <label className="sm:col-span-2">
                    <span className="field-label">Your message</span>
                    <textarea
                      value={form.message}
                      onChange={(event) => update("message", event.target.value.slice(0, 1000))}
                      rows={6}
                      placeholder="Tell us what's going on — the more detail, the faster we can help."
                      className={cn("field resize-none", errors.message && "!border-rose-300 !bg-rose-50/40")}
                    />
                    <span className="mt-1.5 flex items-center justify-between gap-2 text-[10.5px] font-medium text-muted">
                      <span className={errors.message ? "font-semibold text-rose-500" : ""}>
                        {errors.message ?? "Please don't include full card numbers or passwords."}
                      </span>
                      <span>{form.message.length}/1000</span>
                    </span>
                  </label>
                </div>

                <div className="mt-5 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-xs text-[10.5px] leading-relaxed font-medium text-muted">
                    By sending this message you agree to our{" "}
                    <Link href="/privacy" className="font-bold text-brand underline decoration-brand/30 underline-offset-2 transition hover:decoration-brand">
                      privacy policy
                    </Link>
                    . We only use your details to help with this request.
                  </p>
                  <button
                    type="submit"
                    disabled={sending}
                    className="btn-solid inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_16px_30px_-14px_rgba(70,60,230,0.85)] transition hover:brightness-105 active:scale-[0.99] disabled:cursor-wait disabled:opacity-80"
                  >
                    {sending ? (
                      <>
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                        Sending…
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Send message
                      </>
                    )}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Channels */}
        <aside className="space-y-3">
          {channels.map((channel) => {
            const Icon = channel.icon;
            return (
              <div
                key={channel.title}
                className="rounded-[24px] border border-line bg-white p-4 shadow-[0_20px_44px_-38px_rgba(30,20,90,0.45)]"
              >
                <div className="flex items-start gap-3.5">
                  <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl", channel.tone)}>
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[13.5px] font-extrabold text-ink">{channel.title}</h3>
                    <p className="mt-0.5 text-xs font-semibold text-ink-soft">{channel.detail}</p>
                    <p className="mt-1 text-[10.5px] font-medium text-muted">{channel.meta}</p>
                    {channel.action.kind === "chat" ? (
                      <button
                        type="button"
                        onClick={() => channelAction(channel)}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[11px] font-extrabold text-white transition hover:bg-brand"
                      >
                        {channel.action.label}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <a
                        href={channel.action.href}
                        target={channel.action.external ? "_blank" : undefined}
                        rel={channel.action.external ? "noreferrer" : undefined}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 py-2 text-[11px] font-extrabold text-ink transition hover:border-brand/30 hover:text-brand"
                      >
                        {channel.action.label}
                        {channel.action.external ? (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowRight className="h-3.5 w-3.5" />
                        )}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <div className="rounded-[24px] bg-night p-4 text-white">
            <span className="eyebrow-pill eyebrow-pill-light">Before you write</span>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/70">
              Tracking a parcel or need a receipt? Your Orders page has live updates and instant reorders.
            </p>
            <Link
              href="/orders"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-butter transition hover:text-white"
            >
              Go to your orders
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      </div>

      {/* FAQ */}
      <section id="faq" className="mt-12 grid scroll-mt-24 gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10">
        <div>
          <span className="eyebrow-pill">Quick answers</span>
          <h2 className="mt-2.5 text-[28px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[36px]">
            Probably faster than{" "}
            <span className="font-serif font-normal text-brand italic">writing to us.</span>
          </h2>
          <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-muted">
            The questions we hear most, answered properly. Still stuck? The form above reaches a real person.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {["Delivery", "Returns", "Promo codes", "Studio pickup", "Channels"].map((tag) => (
              <span key={tag} className="rounded-full border border-line bg-white px-3 py-1.5 text-[10.5px] font-bold text-ink-soft">
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="divide-y divide-line overflow-hidden rounded-[28px] border border-line bg-white">
          {FAQS.map((faq, index) => {
            const open = openFaq === index;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : index)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4.5 text-left transition hover:bg-paper/60 md:px-6"
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10.5px] font-extrabold",
                        open ? "gradient-brand text-white" : "bg-paper text-muted",
                      )}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[13.5px] font-extrabold text-ink">{faq.question}</span>
                  </span>
                  <ChevronDown
                    className={cn("h-4 w-4 shrink-0 text-muted transition", open && "rotate-180 text-brand")}
                  />
                </button>
                {open ? (
                  <p className="animate-fade-in px-5 pb-5 pl-[60px] text-[12.5px] leading-relaxed text-ink-soft/80 md:px-6 md:pl-[64px]">
                    {faq.answer}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
