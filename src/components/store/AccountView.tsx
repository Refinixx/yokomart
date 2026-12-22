"use client";

/* eslint-disable react-hooks/set-state-in-effect -- account tab follows URL search params and saved order overrides after mount */

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Heart,
  HelpCircle,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  PackageCheck,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  User,
} from "lucide-react";
import Logo from "@/components/brand/Logo";
import { Toggle } from "@/components/admin/ui";
import { useStore } from "@/components/providers/StoreProvider";
import ProductCard from "@/components/store/ProductCard";
import ProgressSteps from "@/components/store/ProgressSteps";
import { useCatalog } from "@/lib/store-catalog";
import { clearAuthSession, updateCustomerAccountEmail, updateCustomerAccountPassword, useAuthSession } from "@/lib/auth";
import { clientDeviceLabel, currentTimeLabel, triggerEmail } from "@/lib/email-trigger";
import { getActiveStoreAccount } from "@/lib/stores";
import { STORE_ORDERS, type StoreOrder, type StoreOrderStatus } from "@/lib/store-orders";
import { ORDER_STATUS_EVENT, loadOrderOverrides, type OrderOverride, type OrderOverrides } from "@/lib/order-status";
import { cn, money } from "@/lib/format";
import { useCurrency } from "@/lib/use-currency";

const TABS = [
  { id: "overview", label: "Overview", icon: ShoppingBag },
  { id: "orders", label: "Orders", icon: PackageCheck },
  { id: "favourites", label: "Favourites", icon: Heart },
  { id: "details", label: "Details", icon: User },
  { id: "support", label: "Support", icon: Mail },
] as const;

type AccountTab = (typeof TABS)[number]["id"];

const STATUS_STYLES: Record<StoreOrderStatus, string> = {
  Processing: "bg-lilac text-brand-deep",
  "In transit": "bg-sky text-blue-700",
  Delivered: "bg-lilac text-brand-deep",
  Returned: "bg-peach text-orange-700",
  Cancelled: "bg-rose text-rose-600",
};

function returnDeadlineLabel(): string {
  return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function withOverride(order: StoreOrder, override?: OrderOverride): StoreOrder {
  if (!override) return order;
  const total = order.steps.length;
  const doneCount =
    override.status === "Delivered"
      ? total
      : override.status === "Shipped"
        ? Math.max(1, total - 1)
        : override.status === "Processing"
          ? Math.min(2, total)
          : 2;
  const status: StoreOrderStatus =
    override.status === "Processing"
      ? "Processing"
      : override.status === "Shipped"
        ? "In transit"
        : override.status === "Delivered"
          ? "Delivered"
          : override.status === "Cancelled"
            ? "Cancelled"
            : "Returned";
  const eta =
    status === "Delivered"
      ? "Delivered — thank you for shopping with YokaMart"
      : status === "In transit"
        ? "On its way — arriving soon"
        : status === "Cancelled"
          ? "Order cancelled — any payment is refunded in full"
          : status === "Returned"
            ? "Return in progress — refund within 5 business days"
            : "Being prepared — updates live";
  const paymentStatus = override.payment ?? order.paymentStatus ?? "Paid";
  const payment =
    paymentStatus === "Refunded"
      ? "Refunded to original method"
      : paymentStatus === "Pending"
        ? "Payment pending"
        : order.payment;
  return {
    ...order,
    status,
    eta,
    paymentStatus,
    payment,
    steps: order.steps.map((step, index) => ({ ...step, done: index < doneCount })),
  };
}

const FAQS = [
  {
    q: "Where is my order?",
    a: "Open the Orders tab in your account to see live tracking, the estimated arrival window and the current status of every parcel.",
  },
  {
    q: "How do returns work?",
    a: "You have 30 days from delivery to return anything that isn't right. Start from the Orders tab and we'll email a prepaid label.",
  },
  {
    q: "Can I change my delivery address?",
    a: "If an order hasn't shipped yet, message our support team with the order number and the new address — we'll update it for you.",
  },
  {
    q: "When will I get my refund?",
    a: "Refunds are issued to your original payment method within 5 business days after your return reaches our studio.",
  },
];

export default function AccountView({ initialTab = "overview" }: { initialTab?: string }) {
  useCurrency();
  const session = useAuthSession();
  const startTab: AccountTab = TABS.some((item) => item.id === initialTab) ? (initialTab as AccountTab) : "overview";
  const [tab, setTab] = useState<AccountTab>(startTab);
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState(() => ({
    name: session?.name || "Alex Morgan",
    email: session?.email || "alex.morgan@example.com",
    phone: "+234 801 555 0142",
    address: "14 Adeola Odeku Street, Victoria Island, Lagos",
  }));
  const initials =
    profile.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "YM";
  const [prefs, setPrefs] = useState({ updates: true, drops: true, sms: false });
  const savedEmailRef = useRef(profile.email);
  const [passwordForm, setPasswordForm] = useState({ next: "", confirm: "" });
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [overrides, setOverrides] = useState<OrderOverrides>({});
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [ticket, setTicket] = useState({ subject: "Order help", message: "" });
  const [confirmClose, setConfirmClose] = useState(false);

  const { favorites, toggleFavorite, cartCount, pushToast } = useStore();
  const { productMap } = useCatalog();

  useEffect(() => {
    setTab(startTab);
  }, [startTab]);

  useEffect(() => {
    if (!session) return;
    setProfile((current) =>
      current.name === session.name && current.email === session.email
        ? current
        : { ...current, name: session.name, email: session.email },
    );
  }, [session]);

  useEffect(() => {
    setOverrides(loadOrderOverrides());
    const sync = () => setOverrides(loadOrderOverrides());
    window.addEventListener(ORDER_STATUS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ORDER_STATUS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const selectTab = (next: AccountTab) => {
    setTab(next);
    try {
      window.history.replaceState(null, "", next === "overview" ? "/account" : `/account?tab=${next}`);
      window.dispatchEvent(new Event("popstate"));
    } catch {
      // History can be unavailable in embedded views; the tab still switches.
    }
  };

  const saved = favorites
    .map((id) => productMap[id])
    .filter(Boolean)
    .slice(0, 3);

  const favouriteProducts = favorites.map((id) => productMap[id]).filter(Boolean);

  const orders = STORE_ORDERS.map((order) => withOverride(order, overrides[order.id]));

  const stats = [
    { label: "Lifetime orders", value: "14", note: "2 this month", icon: ShoppingBag, tone: "border-[#f3e2a4] bg-[#fdf3cf] text-ink", iconTone: "bg-white text-[#b7791f]" },
    { label: "Saved pieces", value: String(favorites.length), note: "In your favourites", icon: Heart, tone: "border-transparent bg-brand text-white", iconTone: "bg-white/15" },
    { label: "Yoka Club points", value: "640", note: "160 to next reward", icon: Sparkles, tone: "border-[#f9d3e0] bg-[#fdeaf1] text-[#9d2c55]", iconTone: "bg-white text-[#d94b7d]" },
    { label: "In your bag", value: String(cartCount), note: cartCount > 0 ? "Ready for checkout" : "Nothing yet", icon: Truck, tone: "border-line bg-paper text-ink", iconTone: "bg-white text-brand" },
  ];

  const saveProfile = () => {
    if (!profile.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
      pushToast("Check your details", "A name and valid email are required.", "error");
      return;
    }
    const previousEmail = savedEmailRef.current;
    const nextEmail = profile.email.trim().toLowerCase();
    const cleanName = profile.name.trim();
    if (previousEmail.toLowerCase() !== nextEmail) {
      updateCustomerAccountEmail(previousEmail, nextEmail, cleanName);
      savedEmailRef.current = nextEmail;
      triggerEmail("email_changed", nextEmail, {
        toName: cleanName,
        vars: {
          firstName: cleanName.split(/\s+/)[0],
          customerName: cleanName,
          email: nextEmail,
          previousEmail,
          newEmail: nextEmail,
          time: currentTimeLabel(),
          device: clientDeviceLabel(),
          appUrl: window.location.origin,
        },
        source: "account-email-change",
      });
      // Security notice to the previous address too, so the old inbox knows about the change.
      triggerEmail("email_changed", previousEmail, {
        toName: cleanName,
        vars: {
          firstName: cleanName.split(/\s+/)[0],
          customerName: cleanName,
          email: previousEmail,
          previousEmail,
          newEmail: nextEmail,
          time: currentTimeLabel(),
          device: clientDeviceLabel(),
          appUrl: window.location.origin,
        },
        source: "account-email-change-previous-address",
      });
    }
    setProfile((current) => ({ ...current, name: cleanName, email: nextEmail }));
    setEditing(false);
    pushToast("Details saved", "Your account details have been updated.", "success");
  };

  const updatePreference = (key: keyof typeof prefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    triggerEmail("email_preferences", profile.email, {
      toName: profile.name,
      vars: {
        firstName: profile.name.split(/\s+/)[0],
        customerName: profile.name,
        email: profile.email,
        preferences: {
          orderUpdates: next.updates,
          drops: next.drops,
          club: next.drops,
          weekly: next.drops,
          sms: next.sms,
        },
        appUrl: window.location.origin,
      },
      source: "account-preferences",
    });
    pushToast("Preferences updated", "We've emailed you a confirmation of your email preferences.", "success");
  };

  const changePassword = () => {
    if (passwordBusy) return;
    if (passwordForm.next.length < 6) {
      pushToast("Password too short", "Use at least 6 characters for your new password.", "error");
      return;
    }
    if (passwordForm.next !== passwordForm.confirm) {
      pushToast("Passwords do not match", "Re-enter the same password in both fields.", "error");
      return;
    }
    setPasswordBusy(true);
    updateCustomerAccountPassword(profile.email, passwordForm.next);
    triggerEmail("password_changed", profile.email, {
      toName: profile.name,
      vars: {
        firstName: profile.name.split(/\s+/)[0],
        customerName: profile.name,
        email: profile.email,
        time: currentTimeLabel(),
        device: clientDeviceLabel(),
        location: "Lagos, Nigeria",
        appUrl: window.location.origin,
      },
      source: "account-password-change",
    });
    setPasswordForm({ next: "", confirm: "" });
    setPasswordBusy(false);
    pushToast("Password updated", "A confirmation email has been sent to " + profile.email + ".", "success");
  };

  const sendTicket = () => {
    if (ticket.message.trim().length < 8) {
      pushToast("Add a little more detail", "Tell us what's going on so we can help quickly.", "error");
      return;
    }
    const messageBody = ticket.message.trim();
    const subject = ticket.subject;
    const ticketId = `YM-HELP-${4820 + Math.floor(Math.random() * 90)}`;
    setTicket({ subject: ticket.subject, message: "" });
    const origin = window.location.origin;
    const ticketTime = currentTimeLabel();
    const account = getActiveStoreAccount();
    const supportInbox = account?.store.supportEmail || account?.owner.email || "hello@yokamart.com";
    triggerEmail("contact_confirmation", profile.email, {
      toName: profile.name,
      vars: {
        firstName: profile.name.split(/\s+/)[0],
        customerName: profile.name,
        email: profile.email,
        ticketId,
        ticketTopic: subject,
        ticketSubject: subject,
        ticketMessage: messageBody,
        time: ticketTime,
        appUrl: origin,
      },
      source: "account-support",
    });
    triggerEmail("support_request_alert", supportInbox, {
      toName: "Support team",
      vars: {
        appUrl: origin,
        storeName: account?.store.name || "YokaMart",
        customerName: profile.name,
        customerEmail: profile.email,
        email: supportInbox,
        ticketId,
        ticketTopic: subject,
        ticketSubject: subject,
        ticketMessage: messageBody,
        time: ticketTime,
      },
      source: "account-support-alert",
    });
    pushToast("Message sent", `Reference ${ticketId} · our support team will reply to your email within 24 hours.`, "success");
  };

  const startReturn = () => {
    const target = orders.find((order) => order.status === "Delivered") ?? orders[0];
    if (!target) {
      pushToast("No orders to return", "Once you receive an order you can start a return here.", "info");
      return;
    }
    const origin = window.location.origin;
    const rma = `RMA-${target.id}-NG`;
    const returnBy = returnDeadlineLabel();
    const items = target.items.map((item) => {
      const product = productMap[item.productId];
      return {
        productId: item.productId,
        name: product?.name ?? item.productId,
        meta: [item.color, item.size].filter(Boolean).join(" · ") || `Qty ${item.qty}`,
        quantity: item.qty,
        unitPrice: product?.price ?? 0,
      };
    });
    triggerEmail("return_requested", profile.email, {
      toName: profile.name,
      vars: {
        appUrl: origin,
        firstName: profile.name.split(/\s+/)[0],
        customerName: profile.name,
        email: profile.email,
        orderNumber: target.id,
        returnRma: rma,
        returnBy,
        returnReason: "Customer requested a return from account",
        refundMethod: target.payment,
        refundAmount: target.total,
        time: currentTimeLabel(),
        items,
      },
      source: "account-start-return",
    });
    pushToast("Return started", `We've emailed RMA ${rma} and your prepaid return steps to ${profile.email}.`, "success");
  };

  const closeAccount = () => {
    const origin = window.location.origin;
    triggerEmail("account_closed", profile.email, {
      toName: profile.name,
      vars: {
        appUrl: origin,
        firstName: profile.name.split(/\s+/)[0],
        customerName: profile.name,
        email: profile.email,
        time: currentTimeLabel(),
        device: clientDeviceLabel(),
      },
      source: "account-close",
    });
    clearAuthSession();
    setConfirmClose(false);
    pushToast("Account closed", "We've emailed you a confirmation. Sorry to see you go.", "info");
    window.setTimeout(() => window.location.assign("/"), 600);
  };

  const detailsSummary = (
    <section className="rounded-[24px] border border-line/80 bg-white p-4 md:p-5">
      <dl className="grid gap-x-5 gap-y-3.5 text-xs sm:grid-cols-2">
        {[
          { label: "Full name", value: profile.name },
          { label: "Email", value: profile.email },
          { label: "Phone", value: profile.phone },
          { label: "Default address", value: profile.address },
        ].map((item) => (
          <div key={item.label} className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-paper text-ink-soft">
              {item.label === "Email" ? <Mail className="h-3.5 w-3.5" /> : item.label === "Full name" ? <User className="h-3.5 w-3.5" /> : item.label === "Phone" ? <Bell className="h-3.5 w-3.5" /> : <Package className="h-3.5 w-3.5" />}
            </span>
            <div className="min-w-0">
              <dt className="text-[9.5px] font-extrabold tracking-[0.08em] text-ink-soft/55 uppercase">{item.label}</dt>
              <dd className="mt-0.5 text-[11.5px] leading-relaxed font-bold text-ink">{item.value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );

  const preferencesCard = (
    <section className="rounded-[24px] border border-line/80 bg-white p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[13px] font-extrabold tracking-[-0.01em] text-ink">Preferences</h3>
        <Link
          href={`/email-preferences?email=${encodeURIComponent(profile.email)}`}
          className="text-[10.5px] font-extrabold text-brand transition-colors duration-200 hover:text-ink"
        >
          Manage email preferences
        </Link>
      </div>
      <div className="mt-3 divide-y divide-line">
        {(
          [
            { key: "updates", title: "Order updates", copy: "Receipts, delivery and tracking by email." },
            { key: "drops", title: "New drops & member prices", copy: "Early access and Yoka Club offers." },
            { key: "sms", title: "Delivery SMS", copy: "A text when your courier is nearby." },
          ] as const
        ).map((pref) => (
          <div key={pref.key} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div>
              <p className="text-[11.5px] font-extrabold text-ink">{pref.title}</p>
              <p className="mt-0.5 text-[10px] font-medium text-ink-soft/60">{pref.copy}</p>
            </div>
            <Toggle
              checked={prefs[pref.key]}
              onChange={(value) => updatePreference(pref.key, value)}
              label={pref.title}
            />
          </div>
        ))}
      </div>
    </section>
  );

  const passwordCard = (
    <section className="rounded-[24px] border border-line/80 bg-white p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[13px] font-extrabold tracking-[-0.01em] text-ink">Password &amp; security</h3>
        <span className="rounded-full bg-paper px-2.5 py-1 text-[9px] font-extrabold tracking-[0.06em] text-muted uppercase">Change password</span>
      </div>
      <p className="mt-1.5 text-[10.5px] leading-relaxed font-medium text-ink-soft/65">
        Choose a new password for {profile.email}. We&apos;ll email you a confirmation the moment it changes.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label>
          <span className="field-label">New password</span>
          <input
            type="password"
            value={passwordForm.next}
            onChange={(event) => setPasswordForm((current) => ({ ...current, next: event.target.value }))}
            placeholder="At least 6 characters"
            autoComplete="new-password"
            className="field !rounded-xl !py-2.5 text-xs"
          />
        </label>
        <label>
          <span className="field-label">Confirm new password</span>
          <input
            type="password"
            value={passwordForm.confirm}
            onChange={(event) => setPasswordForm((current) => ({ ...current, confirm: event.target.value }))}
            placeholder="Repeat new password"
            autoComplete="new-password"
            className="field !rounded-xl !py-2.5 text-xs"
          />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={changePassword}
          disabled={passwordBusy}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-[11.5px] font-extrabold text-white transition-colors duration-200 hover:brightness-110 disabled:opacity-60"
        >
          <ShieldCheck className="h-3.5 w-3.5" /> Update password
        </button>
        <span className="text-[10px] font-medium text-ink-soft/55">You&apos;ll receive a security confirmation email.</span>
      </div>
    </section>
  );

  const merchantCard = (
    <section className="rounded-[24px] bg-ink p-4 text-white md:p-5">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-butter">
          <Store className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[12.5px] font-extrabold">Create your own store on YokaMart</p>
          <p className="mt-0.5 text-[10px] font-medium text-white/55">A guided, prefilled store builder for individuals launching their own storefront.</p>
        </div>
      </div>
      <p className="mt-3 text-[10.5px] leading-relaxed font-medium text-white/65">
        Set up products, delivery zones, orders and payouts from one workspace — your storefront lives inside YokaMart.
      </p>
      <Link
        href="/signup?role=owner"
        className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[10.5px] font-extrabold text-ink transition-colors duration-200 hover:bg-lilac"
      >
        Create my store
        <ArrowUpRight className="h-3 w-3" />
      </Link>
    </section>
  );

  return (
    <div className="px-3 pt-5 pb-10 md:px-6 md:pt-7 xl:px-8">
      <div className="overflow-hidden rounded-[32px] border border-line/80 bg-white p-3 md:p-5 xl:p-6">
        <div className="grid gap-5 lg:grid-cols-[215px_minmax(0,1fr)] xl:gap-7">
          {/* Sidebar */}
          <aside className="min-w-0 lg:sticky lg:top-[100px] lg:self-start">
            <div className="flex items-center justify-between px-2 pt-1">
              <Logo compact />
              <span className="rounded-full border border-line bg-paper px-2.5 py-1 text-[9.5px] font-extrabold tracking-[0.1em] text-ink-soft uppercase lg:hidden">
                {TABS.find((item) => item.id === tab)?.label}
              </span>
            </div>

            <Link
              href="/shop?category=new"
              className="mt-5 flex items-center justify-between gap-2 rounded-2xl border border-line bg-paper/60 px-4 py-3 text-[12.5px] font-extrabold tracking-[-0.01em] whitespace-nowrap text-ink transition-colors duration-200 hover:border-brand/25 hover:bg-paper"
            >
              <span>Shop new arrivals</span>
              <span className="gradient-brand flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white">
                <Plus className="h-4 w-4" />
              </span>
            </Link>

            <nav className="no-scrollbar mt-5 flex gap-1.5 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0" aria-label="Account">
              {TABS.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-[12.5px] font-bold whitespace-nowrap transition-colors duration-200 lg:w-full",
                      active ? "bg-lilac text-brand-deep" : "text-ink-soft/75 hover:bg-paper hover:text-ink",
                    )}
                  >
                    <Icon className={cn("h-[17px] w-[17px]", active ? "text-brand" : "text-ink-soft/60")} />
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.id === "favourites" ? (
                      <span className="rounded-full bg-white px-2 py-0.5 text-[9.5px] font-extrabold text-brand-deep">
                        {favorites.length}
                      </span>
                    ) : null}
                    {item.id === "orders" ? (
                      <span className="rounded-full bg-white px-2 py-0.5 text-[9.5px] font-extrabold text-brand-deep">
                        {orders.length}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            <div className="mt-6 hidden rounded-[22px] border border-line bg-paper/50 p-4 lg:block">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-lilac/70 px-2.5 py-1 text-[9.5px] font-extrabold tracking-[0.08em] text-brand uppercase">
                  <Sparkles className="h-3 w-3" />
                  Yoka Club
                </span>
                <span className="text-[10px] font-extrabold text-ink-soft">All-star</span>
              </div>
              <p className="mt-3 text-[12px] leading-snug font-extrabold text-ink">
                160 points to your next $25 reward.
              </p>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white">
                <div className="h-full w-[80%] rounded-full bg-brand" />
              </div>
              <button
                type="button"
                onClick={() => pushToast("Yoka Club", "You're 160 points from a $25 reward — keep going!", "info")}
                className="mt-3 inline-flex items-center gap-1.5 text-[10.5px] font-extrabold text-brand transition-colors duration-200 hover:text-ink"
              >
                View perks
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>

            <Link
              href="/signup?role=owner"
              className="mt-4 hidden items-start gap-2.5 rounded-[22px] border border-line bg-white p-3.5 transition-colors duration-200 hover:border-brand/20 hover:bg-paper/60 lg:flex"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-ink text-white">
                <Store className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11.5px] font-extrabold text-ink">Create my store</span>
                <span className="mt-0.5 block text-[10px] leading-relaxed font-medium text-ink-soft/65">
                  Seller sign-up, verification and the prefilled store builder for independent stores on YokaMart.
                </span>
              </span>
            </Link>
          </aside>

          {/* Main */}
          <div id="overview" className="min-w-0 scroll-mt-24">
            {/* Top bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div>
                <h2 className="text-[17px] leading-none font-extrabold tracking-[-0.02em] text-ink">My account</h2>
                <p className="mt-2 text-[11.5px] font-semibold text-ink-soft/65">Saturday, 19 December 2026</p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => selectTab("support")}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition-colors duration-200 hover:border-brand/25 hover:bg-paper hover:text-brand"
                  aria-label="Contact support"
                >
                  <Mail className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => pushToast("Notifications", "You're all caught up — 1 parcel is on the way.", "info")}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition-colors duration-200 hover:border-brand/25 hover:bg-paper hover:text-brand"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearAuthSession();
                    window.location.assign("/login?role=customer");
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition-colors duration-200 hover:border-brand/25 hover:bg-paper hover:text-brand"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => selectTab("details")}
                  className="flex items-center gap-2.5 rounded-full border border-line bg-white py-1 pr-3 pl-1 transition-colors duration-200 hover:border-brand/25 hover:bg-paper/60"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-[11px] font-extrabold text-white">
                    {initials}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block text-[11.5px] leading-tight font-extrabold text-ink">{profile.name}</span>
                    <span className="block text-[9.5px] leading-tight font-semibold text-ink-soft/60">Yoka Club member</span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-soft/70" />
                </button>
              </div>
            </div>

            {/* ---------------- Overview ---------------- */}
            {tab === "overview" ? (
              <>
                <section className="relative mt-5 overflow-hidden rounded-[26px] bg-lilac p-6 md:p-8">
                  <div className="absolute -top-10 right-24 h-28 w-28 rounded-full border border-brand/15" />
                  <div className="absolute right-40 bottom-6 h-3 w-3 rounded-full bg-brand/40" />
                  <div className="relative flex flex-wrap items-center justify-between gap-5">
                    <div className="min-w-0 flex-1">
                      <h1 className="text-[32px] leading-[1.02] font-extrabold tracking-[-0.04em] text-ink md:text-[40px]">
                        Hi, {profile.name.split(" ")[0]}
                      </h1>
                      <p className="mt-2.5 max-w-md text-[13px] leading-relaxed font-semibold text-ink-soft/80 md:text-sm">
                        Ready to pick up where you left off? Your parcel, favourites and rewards are all right here.
                      </p>
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white bg-white/85 px-3 py-1.5 text-[10.5px] font-extrabold text-ink">
                          <Truck className="h-3.5 w-3.5 text-brand" />1 parcel on the way
                        </span>
                        <button
                          type="button"
                          onClick={() => selectTab("orders")}
                          className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-2 text-[10.5px] font-extrabold text-white transition-colors duration-200 hover:brightness-110"
                        >
                          Track order
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="relative hidden h-[128px] w-[196px] shrink-0 sm:block">
                      <span className="absolute top-2 right-3 h-24 w-24 rounded-full bg-[#f6cf4f]" />
                      <span className="absolute bottom-0 left-2 h-16 w-16 rounded-full bg-brand/85" />
                      <span className="absolute top-0 left-10 h-6 w-6 rounded-full bg-white/80" />
                      <span className="absolute right-0 bottom-4 h-8 w-8 rotate-12 rounded-2xl bg-[#e66a96]" />
                      <span className="absolute top-3 left-1/2 h-28 w-24 -translate-x-1/2 rotate-3 overflow-hidden rounded-[22px] border-4 border-white bg-white">
                        <Image src="/avatars/1.jpg" alt={profile.name} fill sizes="96px" className="object-cover" />
                      </span>
                      <span className="absolute right-0 bottom-0 flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 text-[9.5px] font-extrabold text-ink">
                        <Sparkles className="h-3 w-3 text-brand" />
                        640 pts
                      </span>
                    </div>
                  </div>
                </section>

                {/* Overview tiles */}
                <div className="mt-6 mb-2.5">
                  <span className="eyebrow-pill">Overview</span>
                </div>
                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {stats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                      <div key={stat.label} className={cn("flex items-center gap-3 rounded-[20px] border p-4", stat.tone)}>
                        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", stat.iconTone)}>
                          <Icon className="h-[18px] w-[18px]" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[22px] leading-none font-extrabold tracking-[-0.03em]">{stat.value}</p>
                          <p className="mt-1 truncate text-[10.5px] font-bold opacity-80">{stat.label}</p>
                          <p className="truncate text-[9.5px] font-semibold opacity-60">{stat.note}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Lists */}
                <div className="mt-6 grid gap-5 xl:grid-cols-[1.12fr_0.88fr]">
                  <div className="space-y-5">
                    <section>
                      <div className="mb-2.5 flex items-center justify-between px-1">
                        <span className="eyebrow-pill">Recent orders</span>
                        <button
                          type="button"
                          onClick={() => selectTab("orders")}
                          className="text-[10.5px] font-extrabold text-brand transition-colors duration-200 hover:text-ink"
                        >
                          View all
                        </button>
                      </div>
                      <div className="divide-y divide-line overflow-hidden rounded-[24px] border border-line/80 bg-white">
                        {orders.slice(0, 2).map((order) => {
                          const first = productMap[order.items[0].productId];
                          return (
                            <div key={order.id} className="flex items-center gap-3.5 p-4">
                              <Link
                                href={`/product/${first.slug}`}
                                className="relative h-[64px] w-[64px] shrink-0 overflow-hidden rounded-[18px] bg-mist"
                              >
                                <Image src={first.image} alt="" fill sizes="64px" className="object-cover" />
                              </Link>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[12.5px] font-extrabold text-ink">
                                  #{order.id} · {first.name}
                                </p>
                                <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed font-medium text-ink-soft/65">
                                  {order.items.reduce((sum, item) => sum + item.qty, 0)} item
                                  {order.items.reduce((sum, item) => sum + item.qty, 0) === 1 ? "" : "s"} · {order.eta}
                                </p>
                                <div className="mt-1.5 flex items-center gap-2">
                                  <span className={cn("pill !px-2 !py-0.5 !text-[9.5px]", STATUS_STYLES[order.status])}>
                                    {order.status}
                                  </span>
                                  <span className="text-[11px] font-extrabold text-ink">{money(order.total)}</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => selectTab("orders")}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-paper text-ink-soft transition-colors duration-200 hover:border-brand hover:bg-brand hover:text-white"
                                aria-label={`Track order ${order.id}`}
                              >
                                <ChevronRight className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    <section>
                      <div className="mb-2.5 flex items-center justify-between px-1">
                        <h3 className="text-[13px] font-extrabold tracking-[-0.01em] text-ink">Account details</h3>
                        <button
                          type="button"
                          onClick={() => selectTab("details")}
                          className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold text-brand transition-colors duration-200 hover:text-ink"
                        >
                          <Pencil className="h-3 w-3" />
                          Manage details
                        </button>
                      </div>
                      {detailsSummary}
                    </section>
                  </div>

                  <div className="space-y-5">
                    <section>
                      <div className="mb-2.5 flex items-center justify-between px-1">
                        <span className="eyebrow-pill">Saved for later</span>
                        <button
                          type="button"
                          onClick={() => selectTab("favourites")}
                          className="text-[10.5px] font-extrabold text-brand transition-colors duration-200 hover:text-ink"
                        >
                          View all
                        </button>
                      </div>
                      {saved.length > 0 ? (
                        <div className="divide-y divide-line rounded-[24px] border border-line/80 bg-white px-4">
                          {saved.map((product) => (
                            <div key={product.id} className="flex items-center gap-3 py-3.5">
                              <Link
                                href={`/product/${product.slug}`}
                                className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-mist"
                              >
                                <Image src={product.image} alt="" fill sizes="48px" className="object-cover" />
                              </Link>
                              <div className="min-w-0 flex-1">
                                <Link
                                  href={`/product/${product.slug}`}
                                  className="block truncate text-[12px] font-extrabold text-ink transition-colors duration-200 hover:text-brand"
                                >
                                  {product.name}
                                </Link>
                                <p className="mt-0.5 text-[10.5px] font-bold text-ink-soft/65">{money(product.price)}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleFavorite(product.id)}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fdf3f5] text-rose-500 transition-colors duration-200 hover:bg-rose-100"
                                aria-label={`Remove ${product.name} from favourites`}
                              >
                                <Heart className="h-3.5 w-3.5 fill-rose-500" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center rounded-[24px] border border-line/80 bg-white px-5 py-7 text-center">
                          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#fdf3f5] text-rose-400">
                            <Heart className="h-5 w-5" />
                          </span>
                          <p className="mt-3 text-xs font-extrabold text-ink">Nothing saved yet</p>
                          <p className="mt-1 text-[10.5px] leading-relaxed font-medium text-ink-soft/60">
                            Tap the heart on any product and it will wait for you here.
                          </p>
                          <Link
                            href="/shop"
                            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-2 text-[10.5px] font-extrabold text-white transition-colors duration-200 hover:brightness-110"
                          >
                            Browse the store
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      )}
                    </section>

                    {merchantCard}
                  </div>
                </div>
              </>
            ) : null}

            {/* ---------------- Orders ---------------- */}
            {tab === "orders" ? (
              <div className="mt-5 space-y-4">
                <div className="px-1">
                  <span className="eyebrow-pill">Order history</span>
                  <h1 className="mt-3 text-[28px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">
                    Your orders, <span className="font-serif font-normal text-brand italic">tracked live.</span>
                  </h1>
                  <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed font-medium text-ink-soft/70">
                    Every parcel, its delivery window and the latest status from our studio — all inside your account.
                  </p>
                </div>

                {orders.map((order) => {
                  const activeIndex = order.steps.findIndex((step) => !step.done);
                  const allDone = activeIndex === -1;
                  const totalQty = order.items.reduce((sum, item) => sum + item.qty, 0);
                  return (
                    <article key={order.id} className="rounded-[24px] border border-line/80 bg-white p-4 md:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-extrabold tracking-[0.12em] text-ink-soft/55 uppercase">
                            Order #{order.id}
                          </p>
                          <p className="mt-1 text-[15px] leading-snug font-extrabold tracking-[-0.01em] text-ink">{order.eta}</p>
                          <p className="mt-0.5 text-[10.5px] font-semibold text-ink-soft/60">
                            Placed {order.placed} · {totalQty} {totalQty === 1 ? "item" : "items"} · {money(order.total)}
                          </p>
                        </div>
                        <span className={cn("pill shrink-0", STATUS_STYLES[order.status])}>{order.status}</span>
                      </div>

                      <div className="mt-4 space-y-2.5">
                        {order.items.map((item) => {
                          const product = productMap[item.productId];
                          if (!product) return null;
                          return (
                            <div key={`${order.id}-${item.productId}-${item.color ?? ""}-${item.size ?? ""}`} className="flex items-center gap-3">
                              <Link
                                href={`/product/${product.slug}`}
                                className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-mist"
                              >
                                <Image src={product.image} alt="" fill sizes="48px" className="object-cover" />
                              </Link>
                              <div className="min-w-0 flex-1">
                                <Link
                                  href={`/product/${product.slug}`}
                                  className="block truncate text-xs font-extrabold text-ink transition-colors duration-200 hover:text-brand"
                                >
                                  {product.name}
                                </Link>
                                <p className="mt-0.5 truncate text-[10.5px] font-semibold text-ink-soft/65">
                                  {[item.color, item.size].filter(Boolean).join(" · ") || product.category} · Qty {item.qty}
                                </p>
                              </div>
                              <span className="shrink-0 text-xs font-extrabold text-ink">{money(product.price * item.qty)}</span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-4 rounded-2xl border border-line bg-paper/70 px-3 py-4">
                        <ProgressSteps
                          steps={order.steps.map((step) => ({ label: step.label, hint: step.date }))}
                          current={allDone ? order.steps.length - 1 : activeIndex}
                          allDone={allDone}
                          showCheck
                        />
                      </div>

                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[10.5px] font-semibold text-ink-soft/70">
                        <span className="inline-flex items-center gap-1.5">
                          <Truck className="h-3.5 w-3.5 text-brand" />
                          {order.carrier} · {order.tracking}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CreditCard className="h-3.5 w-3.5 text-brand" />
                          {order.payment}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Package className="h-3.5 w-3.5 text-brand" />
                          {order.address}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : null}

            {/* ---------------- Favourites ---------------- */}
            {tab === "favourites" ? (
              <div className="mt-5">
                <div className="flex flex-wrap items-end justify-between gap-3 px-1">
                  <div>
                    <span className="eyebrow-pill">Saved pieces</span>
                    <h1 className="mt-3 text-[28px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">
                      Favourites, <span className="font-serif font-normal text-brand italic">all in one place.</span>
                    </h1>
                    <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed font-medium text-ink-soft/70">
                      {favouriteProducts.length > 0
                        ? `${favouriteProducts.length} saved ${favouriteProducts.length === 1 ? "piece" : "pieces"} — pick up right where you left off.`
                        : "Tap the heart on any product and it will wait for you here."}
                    </p>
                  </div>
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2.5 text-[11.5px] font-extrabold text-white transition-colors duration-200 hover:brightness-110"
                  >
                    Browse the store
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {favouriteProducts.length > 0 ? (
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                    {favouriteProducts.map((product, index) => (
                      <ProductCard key={product.id} product={product} priority={index < 2} />
                    ))}
                  </div>
                ) : (
                  <div className="mt-5 flex flex-col items-center rounded-[24px] border border-line/80 bg-white px-5 py-12 text-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fdf3f5] text-rose-400">
                      <Heart className="h-6 w-6" />
                    </span>
                    <p className="mt-4 text-sm font-extrabold text-ink">Nothing saved yet</p>
                    <p className="mt-1 max-w-xs text-[11.5px] leading-relaxed font-medium text-ink-soft/60">
                      Tap the heart on any product and it will wait for you here.
                    </p>
                  </div>
                )}
              </div>
            ) : null}

            {/* ---------------- Details ---------------- */}
            {tab === "details" ? (
              <div className="mt-5 space-y-5">
                <div className="px-1">
                  <span className="eyebrow-pill">Account details</span>
                  <h1 className="mt-3 text-[28px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">
                    Your details, <span className="font-serif font-normal text-brand italic">your way.</span>
                  </h1>
                  <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed font-medium text-ink-soft/70">
                    Keep your contact and delivery information up to date, and choose what you hear about from YokaMart.
                  </p>
                </div>

                <section>
                  <div className="mb-2.5 flex items-center justify-between px-1">
                    <h3 className="text-[13px] font-extrabold tracking-[-0.01em] text-ink">Profile</h3>
                    <button
                      type="button"
                      onClick={() => setEditing((value) => !value)}
                      className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold text-brand transition-colors duration-200 hover:text-ink"
                    >
                      <Pencil className="h-3 w-3" />
                      {editing ? "Cancel editing" : "Edit details"}
                    </button>
                  </div>
                  <div className="rounded-[24px] border border-line/80 bg-white p-4 md:p-5">
                    {editing ? (
                      <div className="grid gap-3.5 sm:grid-cols-2">
                        <label>
                          <span className="field-label">Full name</span>
                          <input
                            value={profile.name}
                            onChange={(event) => setProfile({ ...profile, name: event.target.value })}
                            className="field !rounded-xl !py-2.5 text-xs"
                          />
                        </label>
                        <label>
                          <span className="field-label">Email</span>
                          <input
                            type="email"
                            value={profile.email}
                            onChange={(event) => setProfile({ ...profile, email: event.target.value })}
                            className="field !rounded-xl !py-2.5 text-xs"
                          />
                        </label>
                        <label>
                          <span className="field-label">Phone</span>
                          <input
                            value={profile.phone}
                            onChange={(event) => setProfile({ ...profile, phone: event.target.value })}
                            className="field !rounded-xl !py-2.5 text-xs"
                          />
                        </label>
                        <label>
                          <span className="field-label">Default address</span>
                          <input
                            value={profile.address}
                            onChange={(event) => setProfile({ ...profile, address: event.target.value })}
                            className="field !rounded-xl !py-2.5 text-xs"
                          />
                        </label>
                        <div className="flex gap-2.5 sm:col-span-2">
                          <button
                            type="button"
                            onClick={saveProfile}
                            className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-[11.5px] font-extrabold text-white transition-colors duration-200 hover:brightness-110"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Save details
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditing(false)}
                            className="rounded-xl border border-line px-4 py-2.5 text-[11.5px] font-bold text-ink-soft transition-colors duration-200 hover:border-ink/20"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <dl className="grid gap-x-5 gap-y-3.5 text-xs sm:grid-cols-2">
                        {[
                          { label: "Full name", value: profile.name },
                          { label: "Email", value: profile.email },
                          { label: "Phone", value: profile.phone },
                          { label: "Default address", value: profile.address },
                        ].map((item) => (
                          <div key={item.label} className="flex items-start gap-2.5">
                            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-paper text-ink-soft">
                              {item.label === "Email" ? <Mail className="h-3.5 w-3.5" /> : item.label === "Full name" ? <User className="h-3.5 w-3.5" /> : item.label === "Phone" ? <Bell className="h-3.5 w-3.5" /> : <Package className="h-3.5 w-3.5" />}
                            </span>
                            <div className="min-w-0">
                              <dt className="text-[9.5px] font-extrabold tracking-[0.08em] text-ink-soft/55 uppercase">{item.label}</dt>
                              <dd className="mt-0.5 text-[11.5px] leading-relaxed font-bold text-ink">{item.value}</dd>
                            </div>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                </section>

                {preferencesCard}
                {passwordCard}
                <section className="rounded-[24px] border border-rose-200/80 bg-rose-50/40 p-4 md:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-[13px] font-extrabold tracking-[-0.01em] text-ink">Close account</h3>
                      <p className="mt-1 max-w-lg text-[10.5px] leading-relaxed font-medium text-ink-soft/70">
                        Permanently close your YokaMart account and sign out on all devices. You&apos;ll get a confirmation email
                        and have a 30-day window to restore it with support.
                      </p>
                    </div>
                    {!confirmClose ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClose(true)}
                        className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-[11px] font-extrabold text-rose-600 transition-colors duration-200 hover:bg-rose-50"
                      >
                        Close my account
                      </button>
                    ) : null}
                  </div>
                  {confirmClose ? (
                    <div className="mt-4 rounded-2xl border border-rose-200 bg-white p-4">
                      <p className="text-[11.5px] leading-relaxed font-bold text-ink">
                        Close the account for {profile.email}? You&apos;ll be signed out immediately and receive a confirmation
                        email.
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={closeAccount}
                          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-[11px] font-extrabold text-white transition hover:bg-rose-700"
                        >
                          Yes, close my account
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClose(false)}
                          className="rounded-xl border border-line bg-white px-4 py-2.5 text-[11px] font-extrabold text-ink-soft transition hover:border-ink/20"
                        >
                          Keep my account
                        </button>
                      </div>
                    </div>
                  ) : null}
                </section>
              </div>
            ) : null}

            {/* ---------------- Support ---------------- */}
            {tab === "support" ? (
              <div className="mt-5 space-y-5">
                <div className="px-1">
                  <span className="eyebrow-pill">Support</span>
                  <h1 className="mt-3 text-[28px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[34px]">
                    Real humans, <span className="font-serif font-normal text-brand italic">ready to help.</span>
                  </h1>
                  <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed font-medium text-ink-soft/70">
                    Track a parcel, start a return or send us a message — everything stays right here in your account.
                  </p>
                </div>

                <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                  <section className="rounded-[24px] border border-line/80 bg-white p-4 md:p-5">
                    <h3 className="flex items-center gap-2 text-[13px] font-extrabold text-ink">
                      <MessageCircle className="h-4 w-4 text-brand" />
                      Send us a message
                    </h3>
                    <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
                      <label>
                        <span className="field-label">Your name</span>
                        <input value={profile.name} readOnly className="field !rounded-xl !py-2.5 text-xs !text-ink-soft" />
                      </label>
                      <label>
                        <span className="field-label">Email</span>
                        <input value={profile.email} readOnly className="field !rounded-xl !py-2.5 text-xs !text-ink-soft" />
                      </label>
                      <label className="sm:col-span-2">
                        <span className="field-label">Topic</span>
                        <select
                          value={ticket.subject}
                          onChange={(event) => setTicket({ ...ticket, subject: event.target.value })}
                          className="field !rounded-xl !py-2.5 text-xs"
                        >
                          {["Order help", "Returns & refunds", "Product question", "Account & privacy", "Something else"].map((topic) => (
                            <option key={topic}>{topic}</option>
                          ))}
                        </select>
                      </label>
                      <label className="sm:col-span-2">
                        <span className="field-label">Message</span>
                        <textarea
                          value={ticket.message}
                          onChange={(event) => setTicket({ ...ticket, message: event.target.value })}
                          rows={4}
                          placeholder="Tell us what happened, and include an order number if it helps."
                          className="field !rounded-xl !py-2.5 text-xs"
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={sendTicket}
                      className="mt-3.5 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-[11.5px] font-extrabold text-white transition-colors duration-200 hover:brightness-110"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send message
                    </button>
                    <p className="mt-2.5 text-[10px] font-medium text-ink-soft/55">
                      We reply to {profile.email} within 24 hours, Monday to Saturday.
                    </p>
                  </section>

                  <div className="space-y-4">
                    <section className="rounded-[24px] border border-line/80 bg-white p-4 md:p-5">
                      <h3 className="text-[13px] font-extrabold text-ink">Quick help</h3>
                      <div className="mt-3 space-y-2">
                        <button
                          type="button"
                          onClick={() => selectTab("orders")}
                          className="flex w-full items-center gap-3 rounded-2xl bg-paper/70 px-3.5 py-3 text-left transition-colors duration-200 hover:bg-paper"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand">
                            <Truck className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[11.5px] font-extrabold text-ink">Track an order</span>
                            <span className="block text-[10px] font-medium text-ink-soft/60">See live status in your Orders tab</span>
                          </span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-ink-soft/50" />
                        </button>
                        <button
                          type="button"
                          onClick={startReturn}
                          className="flex w-full items-center gap-3 rounded-2xl bg-paper/70 px-3.5 py-3 text-left transition-colors duration-200 hover:bg-paper"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand">
                            <RotateCcw className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[11.5px] font-extrabold text-ink">Start a return</span>
                            <span className="block text-[10px] font-medium text-ink-soft/60">Free returns within 30 days</span>
                          </span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-ink-soft/50" />
                        </button>
                        <a
                          href="mailto:hello@yokamart.com"
                          className="flex w-full items-center gap-3 rounded-2xl bg-paper/70 px-3.5 py-3 text-left transition-colors duration-200 hover:bg-paper"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand">
                            <Mail className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[11.5px] font-extrabold text-ink">Email us</span>
                            <span className="block text-[10px] font-medium text-ink-soft/60">hello@yokamart.com</span>
                          </span>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-soft/50" />
                        </a>
                      </div>
                    </section>
                    {merchantCard}
                  </div>
                </div>

                <section className="rounded-[24px] border border-line/80 bg-white p-4 md:p-5">
                  <h3 className="flex items-center gap-2 text-[13px] font-extrabold text-ink">
                    <HelpCircle className="h-4 w-4 text-brand" />
                    Frequently asked
                  </h3>
                  <div className="mt-2 divide-y divide-line">
                    {FAQS.map((faq, index) => {
                      const open = openFaq === index;
                      return (
                        <div key={faq.q}>
                          <button
                            type="button"
                            onClick={() => setOpenFaq(open ? null : index)}
                            aria-expanded={open}
                            className="flex w-full items-center justify-between gap-3 py-3.5 text-left"
                          >
                            <span className="text-[11.5px] font-extrabold text-ink">{faq.q}</span>
                            <ChevronDown className={cn("h-4 w-4 shrink-0 text-ink-soft/55 transition-transform duration-200", open && "rotate-180")} />
                          </button>
                          {open ? (
                            <p className="animate-fade-in pb-3.5 text-[11px] leading-relaxed font-medium text-ink-soft/70">{faq.a}</p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
