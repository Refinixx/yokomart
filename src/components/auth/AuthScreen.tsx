"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  UserRound,
} from "lucide-react";
import AuthShowcase from "@/components/auth/AuthShowcase";
import Logo from "@/components/brand/Logo";
import { useStore } from "@/components/providers/StoreProvider";
import {
  DEMO_PASSWORDS,
  EMAIL_PATTERN,
  attemptCustomerLogin,
  attemptOwnerLogin,
  clearAuthSession,
  customerDestination,
  nameFromEmail,
  ownerDestination,
  ownerSignupDestination,
  registerCustomerAccount,
  saveSignupPrefill,
  signInWithSocial,
  useAuthSession,
  type AuthRole,
  type AuthSession,
  type SocialProvider,
} from "@/lib/auth";
import { cn } from "@/lib/format";
import { clientDeviceLabel, currentTimeLabel, triggerEmail } from "@/lib/email-trigger";
import { getStoreAccounts } from "@/lib/stores";

type AuthMode = "login" | "signup";

interface AuthScreenProps {
  mode: AuthMode;
  initialRole?: AuthRole;
  initialNext?: string | null;
}

const ROLE_COPY: Record<AuthMode, Record<AuthRole, { badge: string; title: string; accent: string; copy: string; note: string }>> = {
  login: {
    customer: {
      badge: "YokaMart shopper",
      title: "Shop the edit,",
      accent: "keep every find.",
      copy: "Track orders, save favourites and check out faster across tech, fashion, audio and home — all in one account.",
      note: "Every customer can shop, follow orders and open their own Yoka Store later from the same profile.",
    },
    owner: {
      badge: "Merchant Studio",
      title: "Run your store,",
      accent: "own your admin.",
      copy: "Sign in to your unique store admin workspace to manage products, orders, delivery and your Yoka Store storefront.",
      note: "Store owners are verified at registration and each one gets a private admin workspace — never the platform console.",
    },
  },
  signup: {
    customer: {
      badge: "YokaMart shopper",
      title: "Join YokaMart,",
      accent: "make it yours.",
      copy: "Create one account for faster checkout, live order tracking, saved favourites and Yoka Club rewards across every store.",
      note: "One customer sign-in works across the marketplace — and you can open your own Yoka Store later from your profile.",
    },
    owner: {
      badge: "Merchant Studio",
      title: "Launch your store,",
      accent: "own your admin.",
      copy: "Create your owner sign-in first, then verify your store and contacts to unlock your own admin workspace and store builder.",
      note: "Store owners are verified at registration and each one gets a private admin workspace — never the platform console.",
    },
  },
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[17px] w-[17px] shrink-0" aria-hidden="true">
      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.46a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.92l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.29 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.28a12 12 0 0 0 0 10.76l4.01-3.1Z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" aria-hidden="true">
      <rect width="24" height="24" rx="12" fill="#1877F2" />
      <path
        fill="#fff"
        d="M16.2 15.4l.53-3.44h-3.3v-2.23c0-.94.46-1.86 1.94-1.86h1.5V4.95s-1.36-.24-2.66-.24c-2.72 0-4.5 1.65-4.5 4.64v2.61H6.7v3.44h3.01V24c.6.1 1.23.15 1.86.15s1.25-.05 1.86-.15v-8.6h2.77Z"
      />
    </svg>
  );
}

export default function AuthScreen({ mode, initialRole = "customer", initialNext = null }: AuthScreenProps) {
  const router = useRouter();
  const { pushToast } = useStore();
  const session = useAuthSession();
  const [role, setRole] = useState<AuthRole>(initialRole);
  const [next] = useState<string | null>(initialNext);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [socialBusy, setSocialBusy] = useState<SocialProvider | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const copy = ROLE_COPY[mode][role];
  const isLogin = mode === "login";
  const busy = submitting || Boolean(socialBusy);
  const demoEmail = role === "owner" ? "williams@yokamart.com" : "alex.morgan@example.com";

  const patch = (value: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...value }));
    setErrors((current) => {
      const cleared = { ...current };
      for (const key of Object.keys(value)) delete cleared[key];
      delete cleared.form;
      return cleared;
    });
  };

  const changeRole = (value: AuthRole) => {
    if (value === role || busy) return;
    setRole(value);
    setErrors({});
    setResetSent(false);
    try {
      const params = new URLSearchParams(window.location.search);
      params.set("role", value);
      window.history.replaceState(null, "", `${isLogin ? "/login" : "/signup"}?${params.toString()}`);
    } catch {
      // URL sync is a nicety; the role switch still works.
    }
  };

  const continueHref = (() => {
    const base = isLogin ? "/signup" : "/login";
    const params = new URLSearchParams({ role });
    return `${base}?${params.toString()}`;
  })();

  const destinationFor = (nextRole: AuthRole, nextSession: AuthSession): string => {
    if (nextRole === "owner") {
      const account = getStoreAccounts().find((item) => item.id === nextSession.storeAccountId);
      return account ? ownerDestination(account, next) : "/admin";
    }
    return customerDestination(next);
  };

  const sessionContinue = () => {
    if (!session) return;
    router.push(destinationFor(session.role, session));
  };

  const fillDemo = () => {
    setForm((current) => ({
      ...current,
      email: demoEmail,
      password: DEMO_PASSWORDS[role],
      ...(isLogin ? {} : { name: role === "owner" ? "Alex Morgan" : "Alex Morgan", confirmPassword: DEMO_PASSWORDS[role] }),
    }));
    setErrors({});
    setResetSent(false);
    pushToast("Demo details filled", `Use ${demoEmail} with the demo password to explore ${role === "owner" ? "the store admin" : "a customer account"}.`, "info");
  };

  const requestReset = () => {
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      setErrors((current) => ({ ...current, email: "Enter your email address first, then request a reset link." }));
      return;
    }
    setErrors((current) => ({ ...current, email: "" }));
    setResetSent(true);
    const cleanEmail = form.email.trim();
    triggerEmail("password_reset", cleanEmail, {
      toName: nameFromEmail(cleanEmail),
      vars: {
        email: cleanEmail,
        firstName: nameFromEmail(cleanEmail).split(/\s+/)[0],
        code: String(Math.floor(100000 + Math.random() * 900000)),
        resetUrl: `${window.location.origin}/login?role=${role}&reset=1&email=${encodeURIComponent(cleanEmail)}`,
        device: clientDeviceLabel(),
        time: currentTimeLabel(),
      },
      source: "forgot-password",
    });
    pushToast("Reset link sent", `A demo password reset link was sent to ${form.email.trim()}.`, "success");
  };

  const handleLogin = () => {
    if (busy) return;
    const found: Record<string, string> = {};
    if (!EMAIL_PATTERN.test(form.email.trim())) found.email = "Enter a valid email address.";
    if (!form.password) found.password = "Enter your password.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    window.setTimeout(() => {
      const result = role === "owner" ? attemptOwnerLogin(form.email, form.password) : attemptCustomerLogin(form.email, form.password);
      if (!result.ok) {
        setSubmitting(false);
        setErrors({ [result.field || "form"]: result.error });
        pushToast("Couldn't sign you in", result.error, "error");
        return;
      }
      pushToast("Welcome back", `Signed in as ${result.session.name}.`, "success");
      triggerEmail("login_alert", result.session.email, {
        toName: result.session.name,
        storeId: role === "owner" ? result.session.storeAccountId : undefined,
        vars: {
          firstName: result.session.name.split(/\s+/)[0],
          email: result.session.email,
          role: role === "owner" ? "store owner account" : "customer account",
          device: clientDeviceLabel(),
          location: "Lagos, Nigeria",
          time: currentTimeLabel(),
        },
        source: "login",
      });
      if (role === "owner") {
        const account = result.account ?? getStoreAccounts().find((item) => item.id === result.session.storeAccountId);
        router.push(account ? ownerDestination(account, next) : "/admin");
        return;
      }
      router.push(customerDestination(next));
    }, 520);
  };

  const handleSignup = () => {
    if (busy) return;
    const found: Record<string, string> = {};
    if (form.name.trim().length < 2) found.name = "Enter your full name.";
    if (!EMAIL_PATTERN.test(form.email.trim())) found.email = "Enter a valid email address.";
    if (form.password.length < 6) found.password = "Use at least 6 characters.";
    if (form.confirmPassword !== form.password) found.confirmPassword = "Passwords do not match.";
    if (!agreed) found.terms = "Accept the terms to continue.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    if (role === "owner") {
      const ownerEmail = form.email.trim().toLowerCase();
      const ownerName = form.name.trim();
      saveSignupPrefill({ fullName: ownerName, email: ownerEmail, password: form.password });
      triggerEmail("seller_welcome", ownerEmail, {
        toName: ownerName,
        vars: { firstName: ownerName.split(/\s+/)[0], customerName: ownerName, email: ownerEmail },
        source: "owner-signup",
      });
      pushToast("Owner account started", "Next: verify your store details and contact info to unlock your admin.", "success");
      router.push(ownerSignupDestination());
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      const result = registerCustomerAccount({
        name: form.name,
        email: form.email,
        password: form.password,
      });
      if (!result.ok) {
        setSubmitting(false);
        setErrors({ [result.field || "form"]: result.error });
        pushToast("Couldn't create your account", result.error, "error");
        return;
      }
      pushToast("Welcome to YokaMart", `Your customer account is ready, ${result.session.name}.`, "success");
      const firstName = result.session.name.split(/\s+/)[0];
      triggerEmail("verify_email", result.session.email, {
        toName: result.session.name,
        vars: {
          firstName,
          email: result.session.email,
          code: String(Math.floor(100000 + Math.random() * 900000)),
          verifyUrl: `${window.location.origin}/account`,
        },
        source: "customer-signup",
      });
      triggerEmail("customer_welcome", result.session.email, {
        toName: result.session.name,
        vars: { firstName, customerName: result.session.name, email: result.session.email },
        source: "customer-signup",
      });
      router.push(customerDestination(next));
    }, 560);
  };

  const handleSocial = (provider: SocialProvider) => {
    if (busy) return;
    setSocialBusy(provider);
    window.setTimeout(() => {
      const nextSession = signInWithSocial(provider, role);
      setSocialBusy(null);
      if (!nextSession) {
        pushToast("Social sign-in unavailable", "No demo account is available for this role yet.", "error");
        return;
      }
      pushToast("Signed in", `Welcome ${nextSession.name} — ${provider === "google" ? "Google" : "Facebook"} demo sign-in.`, "success");
      triggerEmail("login_alert", nextSession.email, {
        toName: nextSession.name,
        storeId: nextSession.role === "owner" ? nextSession.storeAccountId : undefined,
        vars: {
          firstName: nextSession.name.split(/\s+/)[0],
          email: nextSession.email,
          role: nextSession.role === "owner" ? "store owner account" : "customer account",
          device: `${provider === "google" ? "Google" : "Facebook"} sign-in · ${clientDeviceLabel()}`,
          location: "Lagos, Nigeria",
          time: currentTimeLabel(),
        },
        source: `social-${provider}`,
      });
      router.push(destinationFor(nextSession.role, nextSession));
    }, 560);
  };

  const heading = isLogin ? "Welcome Back" : role === "owner" ? "Start selling today" : "Create your account";
  const subheading = isLogin
    ? role === "owner"
      ? "Sign in to open your store admin workspace and manage your Yoka Store."
      : "Sign in to track orders, save favourites and check out faster."
    : role === "owner"
      ? "Create your owner sign-in, then verify your store to unlock your own admin dashboard."
      : "Join YokaMart for faster checkout, order tracking and Yoka Club rewards.";

  return (
    <div className="relative min-h-screen overflow-hidden bg-paper px-3 py-4 text-ink sm:px-5 sm:py-6 lg:px-8 lg:py-8">
      <div className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-[var(--ui-lilac)] opacity-70 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-28 h-[420px] w-[420px] rounded-full bg-[var(--ui-brand-soft)] opacity-20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-[var(--ui-lilac)] opacity-50 blur-3xl" />

      <header className="relative z-10 mx-auto mb-4 flex w-full max-w-[1240px] items-center justify-between gap-3 px-1 sm:mb-5">
        <Logo className="h-7" priority />
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[10.5px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand"
          >
            Back to storefront
          </Link>
          <Link
            href={continueHref}
            className="hidden h-9 items-center gap-1.5 rounded-full bg-brand px-3.5 text-[10.5px] font-extrabold text-white transition-colors duration-200 hover:bg-brand-deep sm:inline-flex"
          >
            {isLogin ? "Create account" : "Sign in"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[1240px]">
        <div className="rounded-[34px] border border-line/70 bg-white p-2.5 shadow-[0_46px_110px_-64px_rgba(12,44,34,0.45)] sm:p-3.5 md:rounded-[40px]">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)] lg:gap-0">
            <AuthShowcase badge={copy.badge} title={copy.title} accentWord={copy.accent} copy={copy.copy} note={copy.note} />

            <section className="flex min-w-0 flex-col justify-center px-3 py-5 sm:px-6 md:px-8 lg:px-9 lg:py-10 xl:px-14">
              <div className="flex items-center justify-between gap-3">
                <Logo compact href="/" />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-1 text-[8.5px] font-extrabold tracking-[0.12em] text-muted uppercase">
                  <ShieldCheck className="h-3 w-3 text-brand" />
                  {role === "owner" ? "Seller access" : "Customer access"}
                </span>
              </div>

              <div className="mt-5">
                <h1 className="text-[30px] leading-[1.02] font-extrabold tracking-[-0.045em] text-ink md:text-[36px]">
                  {heading}
                  {isLogin ? (
                    <span className="text-brand">.</span>
                  ) : (
                    <span className="mt-1 block font-serif text-[1.08em] leading-[0.95] font-normal tracking-[-0.02em] text-brand italic">
                      {role === "owner" ? "own your storefront." : "make it yours."}
                    </span>
                  )}
                </h1>
                <p className="mt-2 max-w-md text-[12px] leading-relaxed font-medium text-muted md:text-[12.5px]">{subheading}</p>
              </div>

              {/* Role switch */}
              <div className="mt-5">
                <p className="mb-2 text-[9px] font-extrabold tracking-[0.16em] text-muted uppercase">Continue as</p>
                <div className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-paper p-1" role="tablist" aria-label="Account type">
                  {(
                    [
                      { id: "customer" as const, label: "Customer", hint: "Shop & track orders", icon: ShoppingBag },
                      { id: "owner" as const, label: "Store owner", hint: "Merchant Studio", icon: Store },
                    ]
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = role === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => changeRole(item.id)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-[13px] px-3 py-2.5 text-left transition-colors duration-200",
                          active ? "bg-brand text-white" : "text-ink-soft hover:bg-white hover:text-ink",
                        )}
                      >
                        <Icon className={cn("h-4 w-4 shrink-0", active ? "text-white" : "text-muted")} />
                        <span className="min-w-0">
                          <span className="block text-[11.5px] leading-tight font-extrabold">{item.label}</span>
                          <span className={cn("mt-0.5 block truncate text-[9px] font-semibold", active ? "text-white/70" : "text-muted")}>{item.hint}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {session ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand/15 bg-lilac/50 px-3.5 py-2.5">
                  <p className="min-w-0 text-[10.5px] leading-snug font-bold text-brand-deep">
                    Signed in as {session.name} &middot; {session.role === "owner" ? "Store owner" : "Customer"}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={sessionContinue}
                      className="rounded-full bg-white px-3 py-1.5 text-[10px] font-extrabold text-brand-deep transition-colors duration-200 hover:bg-paper"
                    >
                      Continue
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearAuthSession();
                        pushToast("Signed out", "You can now sign in with another account.", "info");
                      }}
                      className="rounded-full px-2.5 py-1.5 text-[10px] font-extrabold text-brand-deep/70 transition-colors duration-200 hover:text-brand-deep"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              ) : null}

              <form
                className="mt-5 space-y-3.5"
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  if (isLogin) handleLogin();
                  else handleSignup();
                }}
              >
                {errors.form ? (
                  <p className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[11px] font-bold text-rose-600">{errors.form}</p>
                ) : null}

                {!isLogin ? (
                  <AuthField
                    label="Full name"
                    icon={UserRound}
                    value={form.name}
                    onChange={(value) => patch({ name: value })}
                    error={errors.name}
                    placeholder={role === "owner" ? "e.g. Alex Morgan" : "e.g. Alex Morgan"}
                    autoComplete="name"
                  />
                ) : null}

                <AuthField
                  label="Email address"
                  icon={Mail}
                  type="email"
                  value={form.email}
                  onChange={(value) => patch({ email: value })}
                  error={errors.email}
                  placeholder={role === "owner" ? "owner@yourstore.com" : "you@example.com"}
                  autoComplete="email"
                />

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="field-label !mb-1.5">Password</span>
                    {isLogin ? (
                      <button
                        type="button"
                        onClick={requestReset}
                        className="mb-1.5 text-[10px] font-extrabold text-brand transition-colors duration-200 hover:text-ink"
                      >
                        Forgot Password?
                      </button>
                    ) : null}
                  </div>
                  <AuthField
                    label="Password"
                    hideLabel
                    icon={LockKeyhole}
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(value) => patch({ password: value })}
                    error={errors.password}
                    placeholder={isLogin ? "Enter your password" : "6+ characters"}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    trailing={
                      <button
                        type="button"
                        onClick={() => setShowPassword((current) => !current)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted transition-colors duration-200 hover:bg-paper hover:text-ink"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    }
                  />
                  {resetSent ? (
                    <p className="mt-1.5 flex items-center gap-1.5 rounded-xl bg-mint px-3 py-2 text-[10px] leading-relaxed font-bold text-emerald-700">
                      <KeyRound className="h-3 w-3 shrink-0" /> Reset link sent — check {form.email.trim()} for the demo password reset.
                    </p>
                  ) : null}
                </div>

                {!isLogin ? (
                  <>
                    <AuthField
                      label="Confirm password"
                      icon={LockKeyhole}
                      type={showConfirm ? "text" : "password"}
                      value={form.confirmPassword}
                      onChange={(value) => patch({ confirmPassword: value })}
                      error={errors.confirmPassword}
                      placeholder="Repeat your password"
                      autoComplete="new-password"
                      hint={
                        form.confirmPassword && !errors.confirmPassword && form.confirmPassword === form.password ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                            <Check className="h-3 w-3" strokeWidth={3.4} /> Passwords match
                          </span>
                        ) : null
                      }
                      trailing={
                        <button
                          type="button"
                          onClick={() => setShowConfirm((current) => !current)}
                          aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                          className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted transition-colors duration-200 hover:bg-paper hover:text-ink"
                        >
                          {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      }
                    />

                    {role === "owner" ? (
                      <div className="flex items-center gap-1.5 rounded-2xl border border-line bg-paper/60 p-1">
                        {["Account", "Store & verification", "Guidelines"].map((step, index) => (
                          <span
                            key={step}
                            className={cn(
                              "flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-center text-[9.5px] leading-tight font-extrabold",
                              index === 0 ? "bg-white text-brand-deep" : "text-muted",
                            )}
                          >
                            <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[8px]", index === 0 ? "bg-brand text-white" : "bg-line text-muted")}>
                              {index + 1}
                            </span>
                            {step}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-line bg-paper/40 px-3.5 py-3">
                      <span className="relative mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                        <input
                          type="checkbox"
                          checked={agreed}
                          onChange={(event) => {
                            setAgreed(event.target.checked);
                            setErrors((current) => ({ ...current, terms: "" }));
                          }}
                          aria-label="I agree to the Terms and Privacy Policy"
                          className="peer h-[18px] w-[18px] cursor-pointer appearance-none rounded-md border-2 border-line bg-white transition-colors duration-200 checked:border-brand checked:bg-brand"
                        />
                        <Check className="pointer-events-none absolute h-3 w-3 text-white opacity-0 transition-opacity duration-150 peer-checked:opacity-100" strokeWidth={3.8} />
                      </span>
                      <span className="min-w-0 text-[10.5px] leading-relaxed font-medium text-ink-soft">
                        I agree to the YokaMart{" "}
                        <Link href="/terms" className="font-extrabold text-brand underline decoration-brand/30 underline-offset-2" onClick={(event) => event.stopPropagation()}>
                          Terms &amp; Conditions
                        </Link>{" "}
                        and{" "}
                        <Link href="/privacy" className="font-extrabold text-brand underline decoration-brand/30 underline-offset-2" onClick={(event) => event.stopPropagation()}>
                          Privacy Policy
                        </Link>
                        {role === "owner" ? ", and to complete seller verification before launching my store." : "."}
                      </span>
                    </label>
                    {errors.terms ? <p className="-mt-2 text-[10.5px] font-semibold text-rose-500">{errors.terms}</p> : null}
                  </>
                ) : null}

                <button
                  type="submit"
                  disabled={busy}
                  className="gradient-brand inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-6 text-[13px] font-extrabold text-white transition duration-200 hover:brightness-105 active:scale-[0.992] disabled:cursor-not-allowed disabled:opacity-75"
                >
                  {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
                  {submitting
                    ? isLogin
                      ? "Signing you in…"
                      : role === "owner"
                        ? "Preparing your store setup…"
                        : "Creating your account…"
                    : isLogin
                      ? role === "owner"
                        ? "Sign in to my store admin"
                        : "Login"
                      : role === "owner"
                        ? "Continue to store setup"
                        : "Create my account"}
                  {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
                </button>
              </form>

              {isLogin ? (
                <>
                  <div className="mt-5 flex items-center gap-3" aria-hidden="true">
                    <span className="h-px flex-1 bg-line" />
                    <span className="text-[10px] font-bold text-muted">or Login with</span>
                    <span className="h-px flex-1 bg-line" />
                  </div>
                  <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSocial("facebook")}
                      className="inline-flex h-[46px] items-center justify-center gap-2 rounded-2xl border border-line bg-white px-3 text-[11.5px] font-extrabold text-ink transition-colors duration-200 hover:border-brand/30 hover:bg-paper/60 disabled:opacity-60"
                    >
                      {socialBusy === "facebook" ? <LoaderCircle className="h-4 w-4 animate-spin text-muted" /> : <FacebookIcon />}
                      Facebook
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSocial("google")}
                      className="inline-flex h-[46px] items-center justify-center gap-2 rounded-2xl border border-line bg-white px-3 text-[11.5px] font-extrabold text-ink transition-colors duration-200 hover:border-brand/30 hover:bg-paper/60 disabled:opacity-60"
                    >
                      {socialBusy === "google" ? <LoaderCircle className="h-4 w-4 animate-spin text-muted" /> : <GoogleIcon />}
                      Google
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-brand/20 bg-lilac/30 px-3.5 py-2.5">
                    <p className="min-w-0 text-[10px] leading-relaxed font-semibold text-ink-soft">
                      <span className="font-extrabold text-brand-deep">Demo:</span> {demoEmail} &middot; {DEMO_PASSWORDS[role]}
                    </p>
                    <button
                      type="button"
                      onClick={fillDemo}
                      className="shrink-0 rounded-full border border-brand/20 bg-white px-2.5 py-1 text-[9.5px] font-extrabold text-brand-deep transition-colors duration-200 hover:border-brand/40 hover:bg-paper"
                    >
                      Use demo
                    </button>
                  </div>
                </>
              ) : (
                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-line bg-paper/50 px-3.5 py-3">
                  {role === "owner" ? (
                    <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  ) : (
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  )}
                  <p className="text-[10px] leading-relaxed font-medium text-muted">
                    {role === "owner"
                      ? "After this step you'll claim your store handle, pass contact & ID verification and accept the seller guidelines. Everything is saved in this browser for the demo."
                      : "Customer accounts are stored in this browser for the demo. You can open your own Yoka Store any time from your account."}
                  </p>
                </div>
              )}

              <p className="mt-5 text-center text-[11px] font-semibold text-muted">
                {isLogin ? "New to YokaMart?" : "Already have an account?"}{" "}
                <Link href={continueHref} className="font-extrabold text-brand underline decoration-brand/30 underline-offset-2 transition-colors duration-200 hover:text-brand-deep">
                  {isLogin ? "Create an account" : "Sign in instead"}
                </Link>
              </p>
            </section>
          </div>
        </div>

        <p className="mt-4 text-center text-[9.5px] font-semibold text-muted/80">
          Demo authentication &middot; Accounts, sessions and store workspaces are saved in this browser only.
        </p>
      </main>
    </div>
  );
}

function AuthField({
  label,
  hideLabel = false,
  icon: Icon,
  type = "text",
  value,
  onChange,
  error,
  placeholder,
  autoComplete,
  trailing,
  hint,
}: {
  label: string;
  hideLabel?: boolean;
  icon: typeof Mail;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  autoComplete?: string;
  trailing?: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <label className="block">
      {hideLabel ? null : <span className="field-label">{label}</span>}
      <span className="relative block">
        <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-label={label}
          className={cn(
            "h-[48px] w-full rounded-2xl border border-line bg-paper/40 py-2.5 pr-11 pl-11 text-[13px] font-semibold text-ink transition-colors duration-200 placeholder:font-medium placeholder:text-muted/70 focus:border-brand/60 focus:bg-white focus:ring-4 focus:ring-brand/10 focus:outline-none",
            error && "border-rose-300 bg-rose-50/40",
          )}
        />
        {trailing}
      </span>
      {error ? (
        <span className="mt-1.5 block text-[10.5px] font-semibold text-rose-500">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block">{hint}</span>
      ) : null}
    </label>
  );
}
