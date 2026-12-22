"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Heart, Home, LayoutGrid, PackageCheck, User } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { cn, money } from "@/lib/format";

import { useCurrency } from "@/lib/use-currency";
const TABS = [
  { href: "/", label: "Home", icon: Home, match: "home" },
  { href: "/shop", label: "Shop", icon: LayoutGrid, match: "shop" },
  { href: "/account?tab=favourites", label: "Saved", icon: Heart, match: "favourites" },
  { href: "/account?tab=orders", label: "Orders", icon: PackageCheck, match: "orders" },
  { href: "/account", label: "Account", icon: User, match: "account" },
];

export default function MobileChrome() {
  useCurrency();
  const pathname = usePathname();
  const { cartCount, total, openCart } = useStore();
  const hideCartBar = pathname.startsWith("/checkout");

  const [accountTab, setAccountTab] = useState("overview");

  useEffect(() => {
    const sync = () => {
      if (pathname.startsWith("/account")) {
        setAccountTab(new URLSearchParams(window.location.search).get("tab") ?? "overview");
      } else {
        setAccountTab("overview");
      }
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [pathname]);

  const isActive = (match: string) => {
    if (match === "home") return pathname === "/";
    if (match === "shop") return pathname.startsWith("/shop") || pathname.startsWith("/product");
    if (match === "favourites") return (pathname.startsWith("/favorites") || (pathname.startsWith("/account") && accountTab === "favourites"));
    if (match === "orders") return (pathname.startsWith("/orders") || (pathname.startsWith("/account") && accountTab === "orders"));
    return pathname.startsWith("/account") && !["favourites", "orders"].includes(accountTab);
  };

  return (
    <>
      {cartCount > 0 && !hideCartBar ? (
        <div className="fixed inset-x-3 bottom-[74px] z-[85] md:hidden">
          <button
            type="button"
            onClick={openCart}
            className="btn-solid flex w-full items-center justify-between gap-3 rounded-[20px] px-4 py-3.5 text-white shadow-[0_24px_44px_-16px_rgba(60,55,235,0.9)] transition active:scale-[0.99]"
          >
            <span className="flex items-center gap-2.5 text-[13.5px] font-bold">
              <span className="flex h-7 min-w-7 items-center justify-center rounded-[10px] bg-white/20 px-1.5 text-xs font-extrabold">
                {cartCount}
              </span>
              View your cart
            </span>
            <span className="flex items-center gap-1.5 text-sm font-extrabold">
              {money(total)}
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      ) : null}

      <nav
        className="fixed inset-x-0 bottom-0 z-[90] border-t border-line bg-white/95 px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-14px_36px_-24px_rgba(30,20,90,0.35)] backdrop-blur-xl md:hidden"
        aria-label="Mobile navigation"
      >
        <div className="flex items-center justify-around">
          {TABS.map((tab) => {
            const active = isActive(tab.match);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className="relative flex w-[62px] flex-col items-center gap-1 rounded-2xl py-1.5"
                aria-current={active ? "page" : undefined}
              >
                {active ? (
                  <span className="gradient-brand absolute inset-x-3 top-0 h-1 rounded-full" />
                ) : null}
                <span
                  className={cn(
                    "flex h-7 w-10 items-center justify-center rounded-xl transition",
                    active ? "bg-lilac text-brand" : "text-muted",
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className={cn("text-[10px] font-bold", active ? "text-brand-deep" : "text-muted")}>
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
