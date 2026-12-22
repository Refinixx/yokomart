"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  Download,
  Heart,
  LayoutDashboard,
  LogOut,
  PackageCheck,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  UserRound,
  X,
} from "lucide-react";
import Logo, { isThemeWordmark } from "@/components/brand/Logo";
import HeaderMenuPanel, { type HeaderMenuId } from "@/components/store/HeaderMenuPanel";
import { useStore } from "@/components/providers/StoreProvider";
import { clearAuthSession, useAuthSession } from "@/lib/auth";
import { useCatalog } from "@/lib/store-catalog";
import { useStoreRegistry } from "@/lib/stores";
import type { Product } from "@/lib/types";
import { useStorefrontConfig } from "@/lib/storefront";
import { cn, whole } from "@/lib/format";

import { useCurrency } from "@/lib/use-currency";
const TRENDING = ["Headphones", "Smartwatch", "Hoodie", "Desk setup", "Candles", "Deals"];
const NAV_ITEMS: { id: HeaderMenuId; label: string; width: string; align: "left" | "right" }[] = [
  { id: "shop", label: "Shop all", width: "w-[700px]", align: "left" },
  { id: "new", label: "New in", width: "w-[400px]", align: "left" },
  { id: "tech", label: "Tech", width: "w-[400px]", align: "left" },
  { id: "deals", label: "Deals", width: "w-[560px]", align: "right" },
];

function HeaderLogo({ logoUrl, height, compact = false }: { logoUrl?: string; height: number; compact?: boolean }) {
  // Official YokaMart wordmarks (and the empty default) always use the accent-masked Logo
  // so the header mark follows the active website theme colour, never the purple source file.
  if (!isThemeWordmark(logoUrl)) {
    const px = compact ? Math.min(36, Math.max(26, height)) : height;
    return (
      <Link href="/" aria-label="Store home" className="inline-flex min-w-0 shrink-0 items-center">
        <Image
          src={logoUrl as string}
          alt="Store logo"
          width={240}
          height={80}
          unoptimized
          style={{ height: `${px}px`, width: "auto" }}
          className="max-w-[168px] object-contain md:max-w-[210px]"
        />
      </Link>
    );
  }
  return <Logo compact={compact} />;
}

export default function StoreHeader() {
  useCurrency();
  const router = useRouter();
  const { cartCount, openCart, addToCart } = useStore();
  const { products } = useCatalog();
  const storefront = useStorefrontConfig();
  const { header, brand } = storefront;
  const session = useAuthSession();
  const registry = useStoreRegistry();
  const ownerAccount = session?.role === "owner" ? registry.accounts.find((account) => account.id === session.storeAccountId) : null;
  const sessionInitials =
    session?.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "YM";
  const dashboardHref = `/admin?store=${encodeURIComponent(session?.storeAccountId || ownerAccount?.id || "store-yokamart")}`;
  const customLogo = brand.logoUrl?.trim() ?? "";
  const logoHeight = Math.max(24, Math.min(52, brand.logoHeight || 34));
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [accountOpen, setAccountOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<HeaderMenuId | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        const target = window.matchMedia("(min-width: 768px)").matches ? inputRef.current : mobileInputRef.current;
        target?.focus();
        setSearchOpen(true);
      } else if (event.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (desktopSearchRef.current?.contains(target) || mobileSearchRef.current?.contains(target)) return;
      setSearchOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [searchOpen]);

  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [accountOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products.filter((product) =>
      [product.name, product.brand, product.category, product.tagline, product.description]
        .join(" ")
        .toLowerCase()
        .includes(q),
    ).slice(0, 6);
  }, [query, products]);

  const popular = useMemo(() => products.slice(0, 4), [products]);
  const quickAdd = (productId: string) => addToCart(productId);

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
  };

  const openFirstResult = () => {
    if (results[0]) {
      router.push(`/product/${results[0].slug}`);
      closeSearch();
    }
  };

  const cartBadge = cartCount > 0;

  return (
    <>
      <header className="sticky top-0 z-50">
        {/* Announcement strip (desktop) */}
        {header.showAnnouncement ? (
          <div className="announcement-bar gradient-brand hidden px-6 py-2.5 text-[11.5px] font-semibold text-white md:block">
            <div className="mx-auto flex max-w-[1640px] items-center justify-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-butter" />
              <span>{header.announcementPrimary}</span>
              {header.announcementSecondary ? (
                <>
                  <span className="mx-1.5 h-1 w-1 rounded-full bg-white/50" />
                  <span>{header.announcementSecondary}</span>
                </>
              ) : null}
              {header.announcementPromo ? (
                <>
                  <span className="mx-1.5 hidden h-1 w-1 rounded-full bg-white/50 xl:block" />
                  <span className="hidden xl:inline">{header.announcementPromo}</span>
                </>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Desktop header */}
        <div className="hidden border-b border-line/80 bg-paper/92 backdrop-blur-xl md:block">
          <div className="mx-auto flex h-[74px] w-full max-w-[1640px] items-center gap-4 px-5 xl:px-8">
            <HeaderLogo logoUrl={customLogo} height={logoHeight} />

            <div ref={desktopSearchRef} className={cn("relative ml-1 w-[230px] shrink-0 xl:ml-3 xl:w-[260px] 2xl:w-[310px]", !header.showSearch && "hidden")}>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  openFirstResult();
                }}
                role="search"
                className={cn(
                  "flex h-11 w-full items-center gap-2.5 rounded-full border px-4 transition-all duration-200",
                  searchOpen ? "border-brand/35 bg-white" : "border-transparent bg-mist hover:bg-lilac/50",
                )}
              >
                <Search className="h-4 w-4 shrink-0 text-ink-soft" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSearchOpen(true);
                  }}
                  onFocus={() => setSearchOpen(true)}
                  placeholder="Search products, brands…"
                  aria-label="Search products"
                  autoComplete="off"
                  enterKeyHint="search"
                  className="header-search-input min-w-0 flex-1 bg-transparent text-[12.5px] font-semibold text-ink placeholder:font-medium placeholder:text-muted focus:outline-none"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      inputRef.current?.focus();
                    }}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted transition-colors duration-200 hover:bg-white hover:text-ink"
                    aria-label="Clear search"
                  >
                    <X className="h-3 w-3" />
                  </button>
                ) : (
                  <span className="hidden items-center gap-0.5 rounded-md border border-line bg-white px-1.5 py-0.5 text-[10px] font-bold text-muted 2xl:inline-flex">
                    ⌘K
                  </span>
                )}
              </form>
              {searchOpen ? (
                <SearchPanel
                  query={query}
                  results={results}
                  popular={popular}
                  onOpen={closeSearch}
                  onQuickAdd={(id) => {
                    addToCart(id);
                    setSearchOpen(false);
                    setQuery("");
                  }}
                  onTrending={(term) => setQuery(term)}
                />
              ) : null}
            </div>

            <nav ref={navRef} className={cn("relative ml-auto items-center gap-0.5 xl:flex", header.showNav ? "hidden xl:flex" : "hidden")} aria-label="Primary">
              {NAV_ITEMS.map((item) => {
                const open = openMenu === item.id;
                return (
                  <div
                    key={item.id}
                    onMouseEnter={() => setOpenMenu(item.id)}
                    onMouseLeave={() => setOpenMenu((current) => (current === item.id ? null : current))}
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-haspopup="true"
                      onClick={() => setOpenMenu(open ? null : item.id)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-3 py-2 text-[13px] font-semibold transition-colors duration-300",
                        open ? "bg-lilac text-brand-deep" : "text-ink-soft hover:bg-lilac/60 hover:text-brand-deep",
                      )}
                    >
                      {item.label}
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                          open ? "rotate-180 text-brand" : "text-muted",
                        )}
                      />
                    </button>
                    <div
                      className={cn(
                        "absolute top-full left-1/2 z-[70] origin-top -translate-x-1/2 pt-3 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform",
                        item.width,
                        open ? "visible pointer-events-auto translate-y-0 scale-100 opacity-100" : "invisible pointer-events-none -translate-y-2 scale-[0.97] opacity-0",
                      )}
                    >
                      <div className="overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_32px_70px_-28px_rgba(25,18,72,0.45)]">
                        <HeaderMenuPanel menu={item.id} onClose={() => setOpenMenu(null)} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </nav>

            <div className="ml-auto flex items-center gap-1 xl:ml-3 2xl:ml-5">
              {header.showCart ? (
                <button
                  type="button"
                  onClick={openCart}
                  className="relative inline-flex items-center gap-2 rounded-full px-2.5 py-2 text-[13px] font-semibold text-ink-soft transition-colors duration-200 hover:bg-lilac/60 hover:text-brand-deep xl:px-3"
                  aria-label={`Open cart${cartBadge ? `, ${cartCount} items` : ""}`}
                >
                  <span className="relative">
                    <ShoppingBag className="h-[18px] w-[18px]" />
                    {cartBadge ? (
                      <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff7a59] px-1 text-[9px] font-extrabold text-white">
                        {cartCount}
                      </span>
                    ) : null}
                  </span>
                  <span className="hidden lg:inline">Cart</span>
                </button>
              ) : null}

              {header.showAccount ? (
                session ? (
                  <div className="relative ml-1" ref={accountRef}>
                    <button
                      type="button"
                      onClick={() => setAccountOpen((open) => !open)}
                      className="flex items-center gap-1.5 rounded-full p-0.5 transition hover:bg-mist"
                      aria-label="Account menu"
                      aria-expanded={accountOpen}
                    >
                      {session.role === "owner" ? (
                        <span className="gradient-brand flex h-9 w-9 items-center justify-center rounded-full text-[10px] font-extrabold text-white ring-2 ring-white">
                          {sessionInitials}
                        </span>
                      ) : (
                        <span className="relative h-9 w-9 overflow-hidden rounded-full ring-2 ring-white">
                          <Image src="/avatars/1.jpg" alt={session.name} fill sizes="36px" className="object-cover" />
                        </span>
                      )}
                      <ChevronDown className="mr-1 hidden h-3.5 w-3.5 text-muted xl:block" />
                    </button>

                    <div
                      aria-hidden={!accountOpen}
                      className={cn(
                        "absolute top-[calc(100%+12px)] right-0 w-64 origin-top-right rounded-2xl border border-line bg-white p-2 shadow-[0_28px_60px_-24px_rgba(25,18,72,0.45)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform",
                        accountOpen ? "visible translate-y-0 scale-100 opacity-100" : "pointer-events-none invisible -translate-y-2 scale-[0.97] opacity-0",
                      )}
                    >
                      <div className="flex items-center gap-3 rounded-xl bg-paper p-3">
                        {session.role === "owner" ? (
                          <span className="gradient-brand flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-white">
                            {sessionInitials}
                          </span>
                        ) : (
                          <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full">
                            <Image src="/avatars/1.jpg" alt="" fill sizes="40px" className="object-cover" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-ink">{session.name}</p>
                          <p className="truncate text-[11px] text-muted">
                            {session.role === "owner" ? (ownerAccount ? `${ownerAccount.store.name} · Store owner` : "Store owner") : "Yoka Club member"}
                          </p>
                        </div>
                      </div>
                      <div className="mt-1.5 space-y-0.5">
                        {(session.role === "owner"
                          ? [
                              { label: "Store dashboard", href: dashboardHref },
                              { label: "My account", href: "/account" },
                              { label: "Visit storefront", href: "/" },
                            ]
                          : [
                              { label: "My account", href: "/account" },
                              { label: "Orders", href: "/account?tab=orders" },
                              { label: "Favourites", href: "/account?tab=favourites" },
                            ]
                        ).map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setAccountOpen(false)}
                            className="block rounded-xl px-3 py-2.5 text-[13px] font-semibold text-ink-soft transition hover:bg-mist hover:text-ink"
                          >
                            {item.label}
                          </Link>
                        ))}
                      </div>
                      {session.role !== "owner" ? (
                        <>
                          <div className="my-1.5 border-t border-line" />
                          <Link
                            href="/signup?role=owner"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center justify-between gap-2 rounded-xl bg-lilac px-3 py-2.5 text-brand-deep transition-colors duration-200 hover:bg-[#e6defc]"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Store className="h-4 w-4 shrink-0" />
                              <span className="flex flex-col leading-tight">
                                <span className="text-[12.5px] font-bold">Create my store</span>
                                <span className="text-[9.5px] font-semibold text-brand-deep/65">Seller sign-up · verified workspace</span>
                              </span>
                            </span>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                        </>
                      ) : null}
                      <div className="my-1.5 border-t border-line" />
                      <Link
                        href="/download"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-ink-soft transition hover:bg-mist hover:text-ink"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download app
                      </Link>
                      <div className="my-1.5 border-t border-line" />
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          clearAuthSession();
                          router.push("/");
                          router.refresh();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold text-ink-soft transition hover:bg-mist hover:text-ink"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="ml-1 flex items-center gap-1.5">
                    <Link
                      href="/login"
                      className="inline-flex h-9 items-center rounded-full border border-line bg-white px-3.5 text-[11.5px] font-extrabold text-ink transition-colors duration-200 hover:border-brand/30 hover:text-brand"
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/signup"
                      className="inline-flex h-9 items-center rounded-full bg-brand px-3.5 text-[11.5px] font-extrabold text-white transition-colors duration-200 hover:bg-brand-deep"
                    >
                      Sign up
                    </Link>
                  </div>
                )
              ) : null}
            </div>
          </div>
        </div>

        {/* Mobile header — brand first, then balanced account/cart controls and search */}
        <div className="relative border-b border-line/70 bg-paper/94 px-4 pt-3 pb-3 backdrop-blur-xl md:hidden">
          <div className="flex h-11 items-center gap-3">
            <HeaderLogo logoUrl={customLogo} height={logoHeight} compact />
            <div className="ml-auto flex items-center gap-2">
              {header.showAccount ? (
                session ? (
                  <Link
                    href={session.role === "owner" ? dashboardHref : "/account"}
                    aria-label={session.role === "owner" ? "Open store dashboard" : "Account"}
                    className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-line bg-white shadow-sm"
                  >
                    {session.role === "owner" ? (
                      <span className="gradient-brand flex h-full w-full items-center justify-center text-[10.5px] font-extrabold text-white">
                        {sessionInitials}
                      </span>
                    ) : (
                      <Image src="/avatars/1.jpg" alt="" fill sizes="40px" className="object-cover" />
                    )}
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    aria-label="Sign in"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink transition active:scale-95"
                  >
                    <UserRound className="h-[18px] w-[18px]" />
                  </Link>
                )
              ) : null}
              {header.showCart ? (
                <button
                  type="button"
                  onClick={openCart}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink transition active:scale-95"
                  aria-label={`Open cart${cartBadge ? `, ${cartCount} items` : ""}`}
                >
                  <ShoppingBag className="h-[18px] w-[18px]" />
                  {cartBadge ? (
                    <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-extrabold text-white ring-2 ring-paper">
                      {cartCount}
                    </span>
                  ) : null}
                </button>
              ) : null}
            </div>
          </div>

          {header.mobileSearch || header.mobileFilterButton ? (
            <div className="mt-3 flex items-center gap-2">
              {header.mobileSearch ? (
                <div ref={mobileSearchRef} className="relative min-w-0 flex-1">
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      openFirstResult();
                    }}
                    role="search"
                    className={cn(
                      "flex h-11 w-full items-center gap-2.5 rounded-2xl border bg-white px-3.5 transition-all duration-200",
                      searchOpen ? "border-brand/35" : "border-line",
                    )}
                  >
                    <Search className="h-4 w-4 shrink-0 text-muted" />
                    <input
                      ref={mobileInputRef}
                      value={query}
                      onChange={(event) => {
                        setQuery(event.target.value);
                        setSearchOpen(true);
                      }}
                      onFocus={() => setSearchOpen(true)}
                      placeholder="Search products, brands?"
                      aria-label="Search products"
                      autoComplete="off"
                      enterKeyHint="search"
                      className="header-search-input min-w-0 flex-1 bg-transparent text-[12.5px] font-semibold text-ink placeholder:font-medium placeholder:text-muted focus:outline-none"
                    />
                    {query ? (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery("");
                          mobileInputRef.current?.focus();
                        }}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted transition-colors duration-200 hover:bg-paper hover:text-ink"
                        aria-label="Clear search"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </form>
                  {searchOpen ? (
                    <div className="md:hidden">
                      <SearchPanel
                        query={query}
                        results={results}
                        popular={popular}
                        onOpen={closeSearch}
                        onQuickAdd={(id) => {
                          addToCart(id);
                          setSearchOpen(false);
                          setQuery("");
                        }}
                        onTrending={(term) => setQuery(term)}
                        mobile
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}
              {header.mobileFilterButton ? (
                <Link
                  href="/shop#catalog"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-white text-ink transition active:scale-95"
                  aria-label="Browse filters"
                >
                  <SlidersHorizontal className="h-[18px] w-[18px]" />
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

    </>
  );
}

function SearchRow({
  product,
  onOpen,
  onQuickAdd,
}: {
  product: Product;
  onOpen: () => void;
  onQuickAdd: () => void;
}) {
  return (
    <div className="group flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-mist">
      <Link
        href={`/product/${product.slug}`}
        onClick={onOpen}
        className="flex min-w-0 flex-1 items-center gap-3"
      >
        <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-mist">
          <Image src={product.image} alt="" fill sizes="56px" className="object-cover" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-ink">{product.name}</span>
          <span className="mt-0.5 block truncate text-[11px] font-medium text-muted">
            {product.brand} · {product.category}
          </span>
          <span className="mt-1 flex items-center gap-1.5 text-[11px] font-bold text-ink-soft">
            {whole(product.price)}
            <span className="inline-flex items-center gap-0.5 font-medium text-muted">
              <Star className="h-3 w-3 fill-[#f5b82e] text-[#f5b82e]" />
              {product.rating}
            </span>
          </span>
        </span>
      </Link>
      <button
        type="button"
        onClick={onQuickAdd}
        className="mr-1 hidden h-9 shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 text-xs font-bold text-white transition hover:bg-brand sm:inline-flex"
        aria-label={`Add ${product.name} to bag`}
      >
        <Plus className="h-3.5 w-3.5" />
        Add
      </button>
      <Link
        href={`/product/${product.slug}`}
        onClick={onOpen}
        className="mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-ink shadow-sm sm:hidden"
        aria-label={`View ${product.name}`}
      >
        <ArrowUpRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function SearchPanel({
  query,
  results,
  popular,
  onOpen,
  onQuickAdd,
  onTrending,
  mobile = false,
}: {
  query: string;
  results: Product[];
  popular: Product[];
  onOpen: () => void;
  onQuickAdd: (id: string) => void;
  onTrending: (term: string) => void;
  mobile?: boolean;
}) {
  const trimmed = query.trim();
  return (
    <div
      className={cn(
        "animate-delivery-pop absolute top-[calc(100%+10px)] left-0 z-[95] overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_32px_70px_-28px_rgba(25,18,72,0.45)]",
        mobile ? "right-0 w-full min-w-0" : "w-[380px] max-w-[calc(100vw-2rem)]",
      )}
      role="dialog"
      aria-label="Product search suggestions"
    >
      <div data-lenis-prevent className="max-h-[min(70vh,520px)] overflow-y-auto p-2.5">
        {trimmed === "" ? (
          <>
            <div className="px-2.5 pt-1.5 pb-2.5">
              <p className="text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Trending right now</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TRENDING.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onTrending(term)}
                    className="rounded-full border border-line bg-paper px-3 py-1.5 text-[11px] font-bold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:bg-lilac hover:text-brand-deep"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
            <p className="px-2.5 pt-1 pb-1 text-[10px] font-extrabold tracking-[0.16em] text-muted uppercase">Popular picks</p>
            {popular.map((product) => (
              <SearchRow key={product.id} product={product} onOpen={onOpen} onQuickAdd={() => onQuickAdd(product.id)} />
            ))}
          </>
        ) : results.length > 0 ? (
          <>
            <p className="px-2.5 pt-1.5 pb-1.5 text-[11px] font-bold text-muted">
              {results.length} {results.length === 1 ? "result" : "results"} for <span className="text-ink">&ldquo;{trimmed}&rdquo;</span>
            </p>
            {results.map((product) => (
              <SearchRow key={product.id} product={product} onOpen={onOpen} onQuickAdd={() => onQuickAdd(product.id)} />
            ))}
          </>
        ) : (
          <div className="flex flex-col items-center px-5 py-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lilac text-brand">
              <Search className="h-5 w-5" />
            </span>
            <p className="mt-3 text-sm font-extrabold text-ink">No matches for &ldquo;{trimmed}&rdquo;</p>
            <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-muted">
              Try a broader word, or start with one of these popular searches.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {TRENDING.slice(0, 4).map((term) => (
                <button
                  key={term}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => onTrending(term)}
                  className="rounded-full border border-line bg-paper px-3 py-1.5 text-[11px] font-bold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="hidden items-center justify-between border-t border-line bg-paper/70 px-4 py-2 text-[10px] font-semibold text-muted sm:flex">
        <span>Press Enter to open the first match</span>
        <span className="inline-flex items-center gap-1">
          <Star className="h-2.5 w-2.5 fill-[#f5b82e] text-[#f5b82e]" />
          4.9 average from 12k+ shoppers
        </span>
      </div>
    </div>
  );
}
