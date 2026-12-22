"use client";

/* eslint-disable react-hooks/set-state-in-effect -- nav indicator geometry is measured after layout */

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  ChartColumn,
  Check,
  ChevronDown,
  ExternalLink,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Mail,
  Menu,
  MoreHorizontal,
  Package,
  Plug,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
  X,
} from "lucide-react";
import Logo from "@/components/brand/Logo";
import AdminOverview from "@/components/admin/AdminOverview";
import OrdersManager from "@/components/admin/OrdersManager";
import ProductsManager from "@/components/admin/ProductsManager";
import CustomersManager from "@/components/admin/CustomersManager";
import AnalyticsView from "@/components/admin/AnalyticsView";
import IntegrationsManager from "@/components/admin/IntegrationsManager";
import SettingsForm from "@/components/admin/SettingsForm";
import CreateStoreWizard from "@/components/admin/CreateStoreWizard";
import StoreRegistration from "@/components/admin/StoreRegistration";
import PlatformAdminView from "@/components/admin/PlatformAdminView";
import EmailStudioView from "@/components/admin/EmailStudioView";
import { useStore } from "@/components/providers/StoreProvider";
import InstallAppButton from "@/components/pwa/InstallAppButton";
import { clearAuthSession, getAuthSession, useAuthSession } from "@/lib/auth";
import { cn } from "@/lib/format";
import { PLAN_PRICING, planPrice, useVendorStore } from "@/lib/vendor-store";
import { setActiveStoreAccount, useStoreRegistry } from "@/lib/stores";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard },
      { href: "/admin/orders", label: "Orders", icon: Package, badge: "3" },
      { href: "/admin/products", label: "Products", icon: ShoppingBag },
      { href: "/admin/customers", label: "Customers", icon: Users },
    ],
  },
  {
    label: "Grow",
    items: [
      { href: "/admin/analytics", label: "Analytics", icon: ChartColumn },
      { href: "/admin/integrations", label: "Yoka Store", icon: Store },
      { href: "/admin/emails", label: "Emails", icon: Mail },
      { href: "/admin/create-store", label: "Store builder", icon: Sparkles },
      { href: "/admin/platform", label: "Platform admin", icon: Users },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

const NOTIFICATIONS = [  {
    id: 1,
    title: "New order #YM-48213",
    detail: "Ava Thompson · $317.00 · Express",
    time: "2 min ago",
    tone: "bg-lilac text-brand-deep",
    icon: ShoppingBag,
  },
  {
    id: 2,
    title: "Low stock alert",
    detail: "Moto Leather Jacket has 4 units left",
    time: "18 min ago",
    tone: "bg-peach text-orange-600",
    icon: Package,
  },
  {
    id: 3,
    title: "Payout sent",
    detail: "$8,420.00 is on its way to your bank",
    time: "1 hr ago",
    tone: "bg-mint text-emerald-700",
    icon: Check,
  },
];

const ANALYTICS_SUBTABS = [
  { id: "live", label: "Live View" },
  { id: "sales", label: "Sales & Products" },
  { id: "funnel", label: "Cart & Funnel" },
  { id: "platform", label: "Platform Overview", platformOnly: true },
];

const ADMIN_VIEWS: Record<string, ComponentType> = {  "/admin": AdminOverview,
  "/admin/orders": OrdersManager,
  "/admin/products": ProductsManager,
  "/admin/customers": CustomersManager,
  "/admin/analytics": AnalyticsView,
  "/admin/integrations": IntegrationsManager,
  "/admin/create-store": CreateStoreWizard,
  "/admin/register-store": StoreRegistration,
  "/admin/platform": PlatformAdminView,
  "/admin/emails": EmailStudioView,
  "/admin/settings": SettingsForm,
};

export default function AdminShell({ children }: { children?: React.ReactNode }) {
  // Sections render inside this client shell so switching menus is instant (0 ms route fetch).
  void children;
  const pathname = usePathname();
  const { pushToast } = useStore();
  const session = useAuthSession();
  const registry = useStoreRegistry();
  const activeAccount = registry.accounts.find((account) => account.id === registry.activeId) ?? null;
  const storeDisplayName = activeAccount?.store.name?.trim() || "YokaMart";
  const storeHandle = activeAccount?.store.handle?.trim() || "yokamart";
  const storeIsLive = Boolean(activeAccount?.store.launchedAt);
  const ownerName = activeAccount?.owner.fullName?.trim() || "Williams Progress";
  const ownerEmail = activeAccount?.owner.email?.trim() || "williams@yokamart.com";
  const ownerIsMain = ownerName === "Williams Progress";
  const ownerInitials = ownerName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "WS";
  const isPlatformOwner = activeAccount ? activeAccount.role === "owner" : true;
  const ownerRoleLabel = isPlatformOwner ? "Main administrator" : "Store owner";
  const vendorStore = useVendorStore();
  const planId = vendorStore.plan === "starter" ? "starter" : "pro";
  const planCycle = vendorStore.billingCycle === "yearly" ? "yearly" : "monthly";
  const planPricing = planPrice(planId, planCycle);
  const planName = PLAN_PRICING[planId].name;
  const planLine = `${planPricing.amountLabel}${planCycle === "yearly" ? "/year" : "/month"}${planCycle === "yearly" ? ` · 20% off (${planPricing.perMonth.toFixed(2)}/mo)` : " · Save 20% yearly"}`;
  const [path, setPath] = useState(pathname);
  const currentPath = path.startsWith("/admin") ? path : pathname;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [unread, setUnread] = useState(3);
  const [platformPreview, setPlatformPreview] = useState(false);
  const [analyticsTab, setAnalyticsTab] = useState("live");
  const [navIndicator, setNavIndicator] = useState<{ top: number; height: number } | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- keep local workspace path in sync with route changes
    setPath(pathname);
  }, [pathname]);

  useEffect(() => {
    const syncAnalyticsTab = () => {
      const requested = new URLSearchParams(window.location.search).get("tab");
      setAnalyticsTab(requested === "sales" || requested === "funnel" || requested === "platform" ? requested : "live");
    };
    syncAnalyticsTab();
    window.addEventListener("popstate", syncAnalyticsTab);
    return () => window.removeEventListener("popstate", syncAnalyticsTab);
  }, [pathname]);

  useEffect(() => {
    const syncStoreFromUrl = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const storeId = params.get("store");
        if (storeId) setActiveStoreAccount(storeId);
        if (params.get("from") === "platform") setPlatformPreview(true);
      } catch {
        // ignore malformed query strings
      }
    };
    syncStoreFromUrl();
    const onPop = () => {
      setPath(window.location.pathname);
      syncStoreFromUrl();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Seller workspaces are locked to the account that signed in: no other store, no platform console.
  useEffect(() => {
    if (!session || session.role !== "owner") return;
    const sessionAccount = registry.accounts.find((account) => account.id === session.storeAccountId);
    if (!sessionAccount || sessionAccount.role !== "seller") return;
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("store");
    const strayStore = Boolean(requested && requested !== sessionAccount.id);
    const strayPlatform = currentPath.startsWith("/admin/platform");
    if (registry.activeId !== sessionAccount.id) setActiveStoreAccount(sessionAccount.id);
    if (strayStore || strayPlatform) {
      try {
        window.history.replaceState(null, "", `/admin?store=${encodeURIComponent(sessionAccount.id)}`);
      } catch {
        // ignore history failures
      }
      setPath("/admin");
      setPlatformPreview(false);
      window.dispatchEvent(new Event("popstate"));
      pushToast("Your seller workspace", "This account only opens its own store admin.", "info");
    }
  }, [session, registry.accounts, registry.activeId, currentPath, pushToast]);

  // Owner authentication gate — registration stays public so new sellers can onboard.
  useEffect(() => {
    if (currentPath === "/admin/register-store") return;
    // Read the live session directly: the hook snapshot can still be hydrating on first paint.
    const liveSession = getAuthSession() ?? session;
    if (!liveSession) {
      const here = `${window.location.pathname}${window.location.search}`;
      window.location.replace(`/login?role=owner&next=${encodeURIComponent(here)}`);
      return;
    }
    if (liveSession.role !== "owner") {
      window.location.replace("/account");
    }
  }, [session, currentPath]);

  const handleInternalNav = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = event.target as Element | null;
    const anchor = target?.closest?.("a") as HTMLAnchorElement | null;
    if (!anchor) return;
    const href = anchor.getAttribute("href");
    if (!href || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
    if (!href.startsWith("/admin")) return;
    let url: URL;
    try {
      url = new URL(href, window.location.origin);
    } catch {
      return;
    }
    if (!url.pathname.startsWith("/admin")) return;
    event.preventDefault();
    event.stopPropagation();
    window.history.pushState(null, "", url.pathname + url.search + url.hash);
    setPath(url.pathname);
    setSidebarOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
    window.dispatchEvent(new Event("popstate"));
  };

  useEffect(() => {
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [sidebarOpen]);

  // Slide the active pill behind the focused menu item without fading the page content.
  useEffect(() => {
    const measure = () => {
      const nav = navRef.current;
      if (!nav) return;
      const activeEl = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (!activeEl) {
        setNavIndicator(null);
        return;
      }
      const navRect = nav.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();
      setNavIndicator({ top: activeRect.top - navRect.top, height: activeRect.height });
    };
    measure();
    const raf = window.requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
    };
  }, [currentPath, sidebarOpen]);

  const isActive = (href: string) =>
    href === "/admin" ? currentPath === "/admin" : currentPath.startsWith(href);

  if (currentPath === "/admin/register-store") {
    return <StoreRegistration />;
  }

  if (!session || session.role !== "owner") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-4">
        <div className="flex w-full max-w-sm flex-col items-center rounded-[28px] border border-line bg-white px-6 py-8 text-center">
          <Logo compact href={null} className="h-7" />
          <span className="mt-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
            <LoaderCircle className="h-5 w-5 animate-spin" />
          </span>
          <p className="mt-3 text-[12.5px] font-extrabold text-ink">Opening secure owner sign in…</p>
          <p className="mt-1 text-[10.5px] font-medium text-muted">Only verified store owners can open Merchant Studio.</p>
        </div>
      </div>
    );
  }

  const ActiveView = ADMIN_VIEWS[currentPath] ?? AdminOverview;

  return (
    <div className="admin-shell flex min-h-screen bg-[#f8f7f4] text-ink" onClickCapture={handleInternalNav}>
      {sidebarOpen ? (
        <button
          type="button"
          className="animate-fade-in fixed inset-0 z-[65] cursor-default bg-ink/45 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-[70] flex w-[272px] shrink-0 flex-col border-r border-line bg-white transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          sidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full",
        )}
      >
        <div data-lenis-prevent className="flex h-full flex-col overflow-y-auto px-4 py-5">
          <div className="flex items-center justify-between px-1.5">
            <Logo compact />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-paper text-ink lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 rounded-[20px] border border-line bg-paper p-3.5">
            <div className="flex items-center gap-3">
              <span className="gradient-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white">
                <Store className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-extrabold text-ink">{storeDisplayName}</p>
                <p className="mt-0.5 truncate text-[9px] font-semibold text-muted">yokamart.com/store/{storeHandle}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {storeIsLive ? "Native · Live" : "Setup in progress"}
                </p>
              </div>
              <span className="rounded-full bg-white px-2 py-1 text-[9.5px] font-extrabold tracking-wide text-muted uppercase shadow-sm">
                {isPlatformOwner ? "Admin" : "Owner"}
              </span>
            </div>
          </div>

          <nav ref={navRef} className="relative mt-6 flex-1" aria-label="Merchant studio">
            {navIndicator ? (
              <span
                aria-hidden="true"
                className="gradient-brand pointer-events-none absolute right-0 left-0 z-0 rounded-2xl transition-[top,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ top: navIndicator.top, height: navIndicator.height }}
              />
            ) : null}
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="relative z-10 mb-5 last:mb-0">
                <p className="px-3.5 text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">
                  {group.label}
                </p>
                <div className="mt-2 space-y-1">
                  {group.items.filter((item) => item.href !== "/admin/platform" || isPlatformOwner || platformPreview).map((item) => {
                    const active = isActive(item.href);
                    const Icon = item.icon;
                    return (
                      <div key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setSidebarOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "group relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13px] font-bold transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                            active
                              ? "text-white"
                              : "text-ink-soft hover:bg-paper hover:text-ink",
                          )}
                        >
                          <Icon className="h-[18px] w-[18px] shrink-0" />
                          <span className="flex-1">{item.label}</span>
                          {item.badge ? (
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[9.5px] font-extrabold",
                                active
                                  ? "bg-white/20 text-white"
                                  : item.badge === "New"
                                    ? "bg-butter text-ink"
                                    : "bg-lilac text-brand-deep",
                              )}
                            >
                              {item.badge}
                            </span>
                          ) : null}
                        </Link>
                        {item.href === "/admin/analytics" && active ? (
                          <div className="mt-1 ml-8 space-y-0.5 border-l border-line pl-3">
                            {ANALYTICS_SUBTABS.filter((tab) => !tab.platformOnly || isPlatformOwner).map((tab) => {
                              const tabActive = analyticsTab === tab.id;
                              return (
                                <Link
                                  key={tab.id}
                                  href={`/admin/analytics?tab=${tab.id}`}
                                  onClick={() => setSidebarOpen(false)}
                                  className={cn(
                                    "flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors duration-200",
                                    tabActive ? "bg-lilac text-brand-deep" : "text-muted hover:bg-paper hover:text-ink",
                                  )}
                                >
                                  <span className="truncate">{tab.label}</span>
                                  {tabActive ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" /> : null}
                                </Link>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="mt-6 space-y-3">
            <div className="relative overflow-hidden rounded-[22px] bg-night p-4 text-white">
              <div className="absolute -top-10 -right-8 h-28 w-28 rounded-full border border-white/10" />
              <div className="absolute -right-4 -bottom-10 h-24 w-24 rounded-full bg-brand/40 blur-2xl" />
              <span className="relative inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[9.5px] font-extrabold tracking-[0.08em] text-butter uppercase">
                <Sparkles className="h-3 w-3" />
                {planName}
              </span>
              <p className="relative mt-2.5 text-[13px] leading-snug font-extrabold">
                {planId === "pro" ? "0% fees on every native YokaMart order." : "4% per sale on every native YokaMart order."}
              </p>
              <p className="relative mt-1 text-[10.5px] leading-relaxed text-white/55">
                {planLine}
              </p>
              <button
                type="button"
                onClick={() => pushToast(planName, `You're on ${planName} — ${planLine}.`, "success")}
                className="relative mt-3 inline-flex items-center gap-1 text-[10.5px] font-extrabold text-butter transition hover:text-white"
              >
                Manage plan
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>

            <Link
              href="/checkout"
              className="flex items-center justify-between rounded-2xl border border-line px-3.5 py-2.5 text-xs font-bold text-ink-soft transition hover:border-brand/30 hover:text-brand"
            >
              View storefront
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            <div className="flex items-center gap-2.5 px-1 pt-1">
              {ownerIsMain ? (
                <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-white">
                  <Image src="/founders/williams-progress.jpg" alt={ownerName} fill sizes="36px" className="object-cover object-[50%_20%]" />
                </span>
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-[10.5px] font-extrabold text-white ring-2 ring-white">{ownerInitials}</span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-extrabold text-ink">{ownerName}</p>
                <p className="truncate text-[10px] font-medium text-muted">{ownerRoleLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => pushToast("Store workspace", `Signed in as ${ownerName}, ${ownerRoleLabel.toLowerCase()}.`, "info")}
                className="rounded-full p-1.5 text-muted transition hover:bg-paper hover:text-ink"
                aria-label="Workspace info"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-line/70 bg-white/85 backdrop-blur-xl">
          <div className="flex h-[70px] items-center gap-3 px-4 md:px-6 xl:px-8">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-ink lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>

            <div className="relative hidden max-w-md flex-1 md:block">
              <svg
                viewBox="0 0 20 20"
                className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.7" />
                <path d="m13.5 13.5 3.2 3.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
              <input
                placeholder="Search orders, products, customers…"
                aria-label="Search merchant studio"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    pushToast("Search is warming up", "Global search lands with the store API wiring.", "info");
                  }
                }}
                className="h-11 w-full rounded-2xl border border-line bg-paper pr-16 pl-11 text-[13px] font-medium text-ink transition placeholder:text-muted/75 focus:border-brand/40 focus:bg-white focus:outline-none"
              />
              <span className="absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-lg border border-line bg-white px-2 py-1 text-[10px] font-bold text-muted xl:block">
                ⌘K
              </span>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <span className="hidden items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-[11.5px] font-bold text-ink-soft xl:inline-flex">
                <CalendarDays className="h-3.5 w-3.5 text-muted" />
                Dec 18, 2026
              </span>
              <Link
                href="/"
                className="hidden items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-[11.5px] font-bold text-ink-soft transition hover:border-brand/30 hover:text-brand xl:inline-flex"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View storefront
              </Link>

              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((open) => !open);
                    setProfileOpen(false);
                  }}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition hover:border-brand/30 hover:text-brand"
                  aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ""}`}
                  aria-expanded={notifOpen}
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {unread > 0 ? (
                    <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full border border-white bg-[#ff7a59]" />
                  ) : null}
                </button>

                {notifOpen ? (
                  <div className="animate-rise-in absolute top-[calc(100%+12px)] right-0 z-50 w-[320px] rounded-2xl border border-line bg-white p-2 shadow-[0_28px_60px_-24px_rgba(25,18,72,0.45)]">
                    <div className="flex items-center justify-between px-3 py-2">
                      <p className="text-sm font-extrabold text-ink">Notifications</p>
                      <button
                        type="button"
                        onClick={() => {
                          setUnread(0);
                          pushToast("All caught up", "Notifications marked as read.", "info");
                        }}
                        className="text-[10.5px] font-extrabold text-brand transition hover:text-brand-deep"
                      >
                        Mark all read
                      </button>
                    </div>
                    {NOTIFICATIONS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div key={item.id} className="flex gap-3 rounded-xl p-2.5 transition hover:bg-paper">
                          <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", item.tone)}>
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-extrabold text-ink">{item.title}</p>
                            <p className="mt-0.5 truncate text-[11px] font-medium text-muted">{item.detail}</p>
                            <p className="mt-1 text-[10px] font-semibold text-muted/80">{item.time}</p>
                          </div>
                          {unread > 0 ? <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" /> : null}
                        </div>
                      );
                    })}
                    <Link
                      href="/admin/orders"
                      onClick={() => setNotifOpen(false)}
                      className="mt-1 flex items-center justify-center gap-1.5 rounded-xl bg-paper py-2.5 text-[11.5px] font-extrabold text-ink-soft transition hover:text-brand"
                    >
                      View all orders
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ) : null}
              </div>

              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((open) => !open);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pr-2.5 pl-1 transition hover:border-brand/30"
                  aria-label="Profile menu"
                  aria-expanded={profileOpen}
                >
                  {ownerIsMain ? (
                    <span className="relative h-8 w-8 overflow-hidden rounded-full">
                      <Image src="/founders/williams-progress.jpg" alt={ownerName} fill sizes="32px" className="object-cover object-[50%_20%]" />
                    </span>
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-[10px] font-extrabold text-white">{ownerInitials}</span>
                  )}
                  <span className="hidden text-left sm:block">
                    <span className="block text-[11.5px] leading-tight font-extrabold text-ink">{ownerName}</span>
                    <span className="block text-[9.5px] leading-tight font-semibold text-muted">{ownerRoleLabel}</span>
                  </span>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-muted sm:block" />
                </button>

                {profileOpen ? (
                  <div className="animate-rise-in absolute top-[calc(100%+12px)] right-0 z-50 w-60 rounded-2xl border border-line bg-white p-2 shadow-[0_28px_60px_-24px_rgba(25,18,72,0.45)]">
                    <div className="rounded-xl bg-paper px-3 py-2.5">
                      <p className="truncate text-xs font-extrabold text-ink">{ownerName}</p>
                      <p className="truncate text-[10.5px] font-medium text-muted">{ownerEmail}</p>
                      <p className="mt-0.5 truncate text-[9px] font-semibold text-brand">Workspace: /admin?store={activeAccount?.id ?? "store-yokamart"}</p>
                      <p className="mt-0.5 truncate text-[9px] font-semibold text-muted">{ownerRoleLabel}</p>
                    </div>
                    <div className="mt-1.5 space-y-0.5">
                      <Link
                        href="/account"
                        onClick={() => setProfileOpen(false)}
                        className="block rounded-xl px-3 py-2.5 text-[12.5px] font-semibold text-ink-soft transition hover:bg-paper hover:text-ink"
                      >
                        My account
                      </Link>
                      <Link
                        href="/admin/settings"
                        onClick={() => setProfileOpen(false)}
                        className="block rounded-xl px-3 py-2.5 text-[12.5px] font-semibold text-ink-soft transition hover:bg-paper hover:text-ink"
                      >
                        Store settings
                      </Link>
                      <Link
                        href="/admin/integrations"
                        onClick={() => setProfileOpen(false)}
                        className="block rounded-xl px-3 py-2.5 text-[12.5px] font-semibold text-ink-soft transition hover:bg-paper hover:text-ink"
                      >
                        Yoka Store
                      </Link>
                      <InstallAppButton variant="menu" label="Install app" onClick={() => setProfileOpen(false)} />
                    </div>
                    <div className="my-1.5 border-t border-line" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        clearAuthSession();
                        window.location.assign("/login?role=owner");
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[12.5px] font-semibold text-ink-soft transition hover:bg-paper hover:text-ink"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <main className="admin-canvas flex-1 px-4 py-5 md:px-6 md:py-6 xl:px-8 xl:py-7">
          <div className="relative mx-auto w-full max-w-[1560px]">
            {platformPreview && activeAccount && activeAccount.role !== "owner" && currentPath !== "/admin/platform" ? (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand/20 bg-lilac/50 px-4 py-2.5">
                <p className="text-[11px] font-bold text-brand-deep">
                  Main administrator preview &mdash; you are viewing {activeAccount.store.name}&apos;s own admin dashboard.
                </p>
                <Link href="/admin/platform" className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[10px] font-extrabold text-brand-deep transition hover:bg-paper">
                  Back to Platform admin <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : null}
            <ActiveView />
          </div>
        </main>
      </div>
    </div>
  );
}
