"use client";

/* eslint-disable react-hooks/set-state-in-effect -- session is confirmed after mount so server and client markup match */

import { useEffect, useState, type ReactNode } from "react";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { getAuthSession, useAuthSession } from "@/lib/auth";

/**
 * Client-side session gate for demo-protected pages. Redirects guests to /login
 * and preserves the page they were trying to open as the post-login destination.
 */
export default function RequireAuth({
  children,
  allow = "any",
  loginRole = "customer",
  label = "Checking your account…",
}: {
  children: ReactNode;
  allow?: "any" | "customer" | "owner";
  loginRole?: "customer" | "owner";
  label?: string;
}) {
  const session = useAuthSession();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (session || getAuthSession()) {
      setReady(true);
      return;
    }
    // Give useSyncExternalStore a beat to read localStorage after hydration.
    const timer = window.setTimeout(() => setReady(true), 90);
    return () => window.clearTimeout(timer);
  }, [session]);

  useEffect(() => {
    if (!ready) return;
    const here = `${window.location.pathname}${window.location.search}`;
    const liveSession = session ?? getAuthSession();
    if (!liveSession) {
      window.location.replace(`/login?role=${loginRole}&next=${encodeURIComponent(here)}`);
      return;
    }
    if (allow !== "any" && liveSession.role !== allow) {
      // Customers never enter owner dashboards, and owners browse the storefront as customers.
      window.location.replace(liveSession.role === "owner" ? `/admin?store=${encodeURIComponent(liveSession.storeAccountId || "store-yokamart")}` : "/account");
    }
  }, [ready, session, allow, loginRole]);

  if (!ready || !session || (allow !== "any" && session.role !== allow)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 py-16">
        <div className="flex w-full max-w-sm flex-col items-center rounded-[28px] border border-line bg-white px-6 py-8 text-center">
          <Logo compact href={null} className="h-7" />
          <span className="mt-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
            {ready && !session ? <ShieldCheck className="h-5 w-5" /> : <LoaderCircle className="h-5 w-5 animate-spin" />}
          </span>
          <p className="mt-3 text-[12.5px] font-extrabold text-ink">{label}</p>
          <p className="mt-1 text-[10.5px] font-medium text-muted">
            {ready && !session ? "Taking you to secure sign in…" : "Opening your YokaMart account."}
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
