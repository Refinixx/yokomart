"use client";

/* eslint-disable react-hooks/set-state-in-effect -- signup prefill and timers hydrate after mount */

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  Eye,
  EyeOff,
  FileCheck2,
  LoaderCircle,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  Rocket,
  ShieldCheck,
  Sparkles,
  Store,
  UserRound,
} from "lucide-react";
import AdminSelect from "@/components/admin/AdminSelect";
import AuthShowcase from "@/components/auth/AuthShowcase";
import Logo from "@/components/brand/Logo";
import { useStore } from "@/components/providers/StoreProvider";
import { consumeSignupPrefill, saveAuthSession } from "@/lib/auth";
import { triggerEmail } from "@/lib/email-trigger";
import { cn } from "@/lib/format";
import { registerStoreAccount, type StoreAccount } from "@/lib/stores";

const STEPS = [
  { label: "Owner account", hint: "Tell us who is opening the store.", icon: UserRound },
  { label: "Store & verification", hint: "Claim your storefront and verify your contact details.", icon: FileCheck2 },
  { label: "Guidelines", hint: "Accept the community rules and seller best practices.", icon: ShieldCheck },
] as const;

const CATEGORIES = ["Fashion & merch", "Tech & gadgets", "Beauty & care", "Home & living", "Food & drinks", "Everything"];
const SELLER_TYPES = ["Individual seller", "Registered business"];
const ID_TYPES = ["NIN", "Driver's licence", "International passport", "CAC registration"];

const DEMO_FORM = {
  fullName: "Alex Morgan",
  email: "alex.morgan@example.com",
  phone: "+234 803 555 0142",
  password: "Yokamart#2026",
  confirmPassword: "Yokamart#2026",
  storeName: "Alex's Yoka Store",
  handle: "alex-yoka-store",
  category: "Fashion & merch",
  sellerType: "Individual seller",
  idType: "NIN",
  idNumber: "12345678901",
};

function slugifyHandle(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

function passwordScore(value: string): number {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 6) score += 1;
  if (value.length >= 10) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/[0-9]/.test(value) && /[^A-Za-z0-9]/.test(value)) score += 1;
  return Math.min(4, score);
}

const STRENGTH_META = [
  { label: "Too short", tone: "bg-rose-400", text: "text-rose-500" },
  { label: "Weak", tone: "bg-rose-400", text: "text-rose-500" },
  { label: "Fair", tone: "bg-amber-400", text: "text-amber-600" },
  { label: "Good", tone: "bg-emerald-500", text: "text-emerald-600" },
  { label: "Strong", tone: "bg-emerald-500", text: "text-emerald-600" },
];

const inputClass =
  "h-[48px] w-full rounded-2xl border border-line bg-paper/40 py-2.5 pr-10 pl-11 text-[12.5px] font-semibold text-ink transition-colors duration-200 placeholder:font-medium placeholder:text-muted/70 focus:border-brand/60 focus:bg-white focus:ring-4 focus:ring-brand/10 focus:outline-none";

export default function StoreRegistration() {
  const { pushToast } = useStore();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(DEMO_FORM);
  const [handleTouched, setHandleTouched] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sentCode, setSentCode] = useState("");
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [agreed, setAgreed] = useState({ guidelines: true, bestPractices: true, terms: true, privacy: true });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<StoreAccount | null>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const otpCode = otp.join("");
  const codeVerified = Boolean(sentCode) && otpCode === sentCode;
  const strength = passwordScore(form.password);
  const strengthMeta = STRENGTH_META[strength];

  useEffect(() => {
    const prefill = consumeSignupPrefill();
    if (!prefill) return;
    setForm((current) => ({
      ...current,
      fullName: prefill.fullName || current.fullName,
      email: prefill.email || current.email,
      password: prefill.password || current.password,
      confirmPassword: prefill.password || current.confirmPassword,
    }));
  }, []);

  const patch = (value: Partial<typeof DEMO_FORM>) => {
    setForm((current) => ({ ...current, ...value }));
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(value)) delete next[key];
      return next;
    });
  };

  const setOtpDigits = (next: string[]) => {
    setOtp(next);
    setErrors((current) => ({ ...current, verifyCode: "" }));
  };

  const goToDashboard = (id: string) => {
    try {
      window.history.pushState(null, "", `/admin?store=${encodeURIComponent(id)}`);
      window.dispatchEvent(new Event("popstate"));
    } catch {
      window.location.href = `/admin?store=${encodeURIComponent(id)}`;
    }
  };

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => goToDashboard(success.id), 3000);
    return () => window.clearTimeout(timer);
  }, [success]);

  const validateStep = (index: number): Record<string, string> => {
    const next: Record<string, string> = {};
    if (index === 0) {
      if (form.fullName.trim().length < 3) next.fullName = "Enter your full name.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Enter a valid email address.";
      if (form.phone.replace(/[^0-9]/g, "").length < 10) next.phone = "Enter a valid phone number.";
      if (form.password.length < 6) next.password = "Use at least 6 characters.";
      if (form.confirmPassword !== form.password) next.confirmPassword = "Passwords do not match.";
    }
    if (index === 1) {
      if (form.storeName.trim().length < 3) next.storeName = "Give your store a name.";
      if (slugifyHandle(form.handle).length < 3) next.handle = "Use at least 3 letters or numbers.";
      if (form.idNumber.trim().length < 6) next.idNumber = "Enter a valid ID number.";
      if (!sentCode) next.verifyCode = "Send a verification code first.";
      else if (otpCode !== sentCode) next.verifyCode = "That code does not match. Try again.";
    }
    if (index === 2) {
      if (!agreed.guidelines) next.guidelines = "Accept the community guidelines to continue.";
      if (!agreed.bestPractices) next.bestPractices = "Accept the seller best practices to continue.";
      if (!agreed.terms) next.terms = "Accept the seller terms.";
      if (!agreed.privacy) next.privacy = "Accept the privacy and legal terms.";
    }
    return next;
  };

  const scrollTopSmooth = () => {
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const next = () => {
    const found = validateStep(step);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      pushToast("Check the highlighted fields", "A few registration details still need your attention.", "error");
      return;
    }
    if (step < STEPS.length - 1) {
      setStep((current) => current + 1);
      scrollTopSmooth();
    }
  };

  const back = () => {
    setErrors({});
    setStep((current) => Math.max(0, current - 1));
    scrollTopSmooth();
  };

  const sendCode = () => {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
    const phoneOk = form.phone.replace(/[^0-9]/g, "").length >= 10;
    if (!emailOk || !phoneOk) {
      setErrors((current) => ({
        ...current,
        ...(emailOk ? {} : { email: "Enter a valid email first." }),
        ...(phoneOk ? {} : { phone: "Enter a valid phone first." }),
      }));
      pushToast("Contact details needed", "Add a valid email and phone before sending your code.", "error");
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setSentCode(code);
    setOtpDigits(["", "", "", "", "", ""]);
    triggerEmail("seller_verify_email", form.email.trim(), {
      toName: form.fullName,
      vars: {
        firstName: form.fullName.trim().split(/\s+/)[0],
        customerName: form.fullName.trim(),
        ownerName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        code,
      },
      source: "seller-verification",
    });
    pushToast("Verification code sent", `Demo code: ${code} — enter it below to verify your email and phone.`, "success");
    window.setTimeout(() => otpRefs.current[0]?.focus(), 80);
  };

  const useDemoCode = () => {
    if (!sentCode) return;
    setOtpDigits(sentCode.split(""));
    setErrors((current) => ({ ...current, verifyCode: "" }));
    otpRefs.current[5]?.focus();
  };

  const handleOtpChange = (index: number, raw: string) => {
    const digits = raw.replace(/[^0-9]/g, "");
    const nextDigits = [...otp];
    if (!digits) {
      nextDigits[index] = "";
      setOtpDigits(nextDigits);
      return;
    }
    if (digits.length > 1) {
      for (let i = 0; i < digits.length && index + i < 6; i += 1) nextDigits[index + i] = digits[i];
      setOtpDigits(nextDigits);
      otpRefs.current[Math.min(5, index + digits.length)]?.focus();
      return;
    }
    nextDigits[index] = digits;
    setOtpDigits(nextDigits);
    if (index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !otp[index] && index > 0) {
      event.preventDefault();
      const nextDigits = [...otp];
      nextDigits[index - 1] = "";
      setOtpDigits(nextDigits);
      otpRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      otpRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < 5) {
      event.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  };

  const submit = () => {
    if (submitting) return;
    const found = { ...validateStep(1), ...validateStep(2) };
    setErrors(found);
    if (Object.keys(found).length > 0) {
      if (!sentCode || otpCode !== sentCode) setStep(1);
      pushToast("Registration incomplete", "Finish verification and accept the guidelines first.", "error");
      return;
    }
    setSubmitting(true);
    window.setTimeout(() => {
      const account = registerStoreAccount({
        owner: {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          password: form.password,
          idType: form.idType,
          idNumber: form.idNumber,
        },
        store: {
          name: form.storeName,
          handle: slugifyHandle(form.handle),
          category: form.category,
        },
      });
      saveAuthSession({
        role: "owner",
        name: account.owner.fullName,
        email: account.owner.email,
        storeAccountId: account.id,
        provider: "email",
      });
      setSubmitting(false);
      setSuccess(account);
      triggerEmail("store_registration_approved", account.owner.email, {
        toName: account.owner.fullName,
        storeId: account.id,
        vars: {
          firstName: account.owner.fullName.split(/\s+/)[0],
          customerName: account.owner.fullName,
          email: account.owner.email,
          storeName: account.store.name,
          storeHandle: account.store.handle,
          workspaceUrl: `${window.location.origin}/admin?store=${account.id}`,
          planName: "Merchant Pro",
        },
        source: "seller-registration",
      });
      pushToast("Registration approved", `${account.store.name} is verified — opening your store admin dashboard.`, "success");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 650);
  };

  if (success) {
    return (
      <div className="relative min-h-screen overflow-x-hidden bg-paper px-3 py-4 text-ink sm:px-5 sm:py-6 lg:px-8 lg:py-8">
        <div className="pointer-events-none absolute -top-24 -left-20 h-80 w-80 rounded-full bg-[var(--ui-lilac)] opacity-70 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-[var(--ui-brand-soft)] opacity-20 blur-3xl" />
        <header className="relative z-10 mx-auto mb-4 flex w-full max-w-[1180px] items-center justify-between gap-3 px-1 sm:mb-5">
          <Logo className="h-7" priority />
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[10.5px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand"
          >
            Back to storefront
          </Link>
        </header>
        <main className="relative z-10 mx-auto w-full max-w-[1180px]">
          <div className="rounded-[34px] border border-line/70 bg-white p-2.5 shadow-[0_46px_110px_-64px_rgba(12,44,34,0.45)] sm:p-3.5 md:rounded-[40px]">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)]">
              <AuthShowcase
                badge="Registration approved"
                title="Your store is"
                accentWord="ready to launch."
                copy="Identity, contact and guidelines are verified. Your own store admin workspace is live — step into Merchant Studio and shape your storefront."
                note="Your dashboard opens automatically in a few seconds."
              />
              <section className="animate-step-in flex min-w-0 flex-col justify-center px-3 py-6 sm:px-6 md:px-8 lg:px-9 lg:py-10 xl:px-12">
                <div className="flex items-center justify-between gap-3">
                  <Logo compact href={null} />
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-1 text-[9px] font-extrabold text-emerald-700">
                    <Check className="h-3 w-3" strokeWidth={3.4} /> Seller verified
                  </span>
                </div>

                <div className="mt-6 flex items-center gap-3">
                  <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-mint text-emerald-700">
                    <BadgeCheck className="h-6 w-6" />
                    <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white">
                      <Check className="h-3 w-3" strokeWidth={3.4} />
                    </span>
                  </span>
                  <span className="rounded-full border border-brand/15 bg-lilac/60 px-3 py-1.5 text-[9px] font-extrabold tracking-[0.14em] text-brand-deep uppercase">
                    Registration approved &middot; Verified seller
                  </span>
                </div>

                <h1 className="mt-4 text-[30px] leading-[1.02] font-extrabold tracking-[-0.045em] text-ink md:text-[37px]">
                  {success.store.name} is{" "}
                  <span className="font-serif font-normal text-brand italic">ready for its workspace.</span>
                </h1>
                <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed font-medium text-muted">
                  Welcome, {success.owner.fullName}. Your seller account passed identity and contact verification, and your own
                  store admin workspace has been created.
                </p>

                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  {["Identity verified", "Email & phone verified", "Guidelines accepted", "Unique workspace created"].map((item) => (
                    <span key={item} className="inline-flex items-center gap-2 rounded-2xl border border-line bg-paper/50 px-3.5 py-2.5 text-[11px] font-extrabold text-ink">
                      <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" /> {item}
                    </span>
                  ))}
                </div>

                <div className="gradient-brand relative mt-4 overflow-hidden rounded-[22px] px-4 py-3.5 text-left text-white">
                  <div className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full border border-white/15" />
                  <p className="text-[9px] font-extrabold tracking-[0.14em] text-white/65 uppercase">Your unique store admin page</p>
                  <p className="mt-1 truncate font-mono text-[11.5px] font-extrabold">yokamart.com/admin?store={success.id}</p>
                </div>

                <div className="mt-6 flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => goToDashboard(success.id)}
                    className="btn-solid inline-flex h-[48px] items-center justify-center gap-2 rounded-2xl px-6 text-[12.5px] font-extrabold text-white transition hover:brightness-105"
                  >
                    Open my store dashboard
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <span className="inline-flex items-center justify-center gap-1.5 text-[10.5px] font-bold text-muted">
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin text-brand" />
                    Opening automatically&hellip;
                  </span>
                </div>
              </section>
            </div>
          </div>
          <p className="mt-4 text-center text-[9.5px] font-semibold text-muted/80">
            Demo registration &middot; Account sessions and store workspaces are saved in this browser only.
          </p>
        </main>
      </div>
    );
  }

  const progress = Math.round(((step + 1) / STEPS.length) * 100);
  const currentStep = STEPS[step];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-paper px-3 py-4 text-ink sm:px-5 sm:py-6 lg:px-8 lg:py-8">
      <div className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-[var(--ui-lilac)] opacity-70 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-28 h-[420px] w-[420px] rounded-full bg-[var(--ui-brand-soft)] opacity-20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-[var(--ui-lilac)] opacity-50 blur-3xl" />

      <header className="relative z-10 mx-auto mb-4 flex w-full max-w-[1240px] items-center justify-between gap-3 px-1 sm:mb-5">
        <Logo className="h-7" priority />
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[10.5px] font-extrabold text-ink-soft transition-colors duration-200 hover:border-brand/30 hover:text-brand sm:inline-flex"
          >
            Back to storefront
          </Link>
          <Link
            href="/login?role=owner"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand px-3.5 text-[10.5px] font-extrabold text-white transition-colors duration-200 hover:bg-brand-deep"
          >
            Sign in
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[1240px]">
        <div className="rounded-[34px] border border-line/70 bg-white p-2.5 shadow-[0_46px_110px_-64px_rgba(12,44,34,0.45)] sm:p-3.5 md:rounded-[40px]">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <AuthShowcase
              badge="Merchant onboarding"
              title="Register once."
              accentWord="Own your admin."
              copy="Complete seller verification to unlock your own store admin dashboard, then shape your Yoka Store in the store builder."
              note="Demo registration — your details stay in this browser and are prefilled for easy prototyping."
            />

            <section className="min-w-0 px-3 py-5 sm:px-6 md:px-8 lg:px-7 lg:py-9 xl:px-10">
              <div className="flex items-center justify-between gap-3">
                <Logo compact href={null} />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-1 text-[8.5px] font-extrabold tracking-[0.12em] text-muted uppercase">
                  <ShieldCheck className="h-3 w-3 text-brand" />
                  Seller onboarding
                </span>
              </div>

              <div className="mt-5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-2 text-[9.5px] font-extrabold tracking-[0.14em] text-brand uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                    Step {step + 1} of {STEPS.length} &middot; {progress}% complete
                  </p>
                  <h1 className="mt-2 text-[26px] leading-[1.04] font-extrabold tracking-[-0.04em] text-ink md:text-[30px]">
                    {currentStep.label}
                  </h1>
                  <p className="mt-1.5 text-[11.5px] font-medium text-muted">{currentStep.hint}</p>
                </div>
              </div>

              <div className="mt-5 flex items-center" aria-label="Registration steps">
                {STEPS.map((item, index) => {
                  const Icon = item.icon;
                  const active = index === step;
                  const done = index < step;
                  return (
                    <div key={item.label} className={cn("flex items-center", index < STEPS.length - 1 && "flex-1")}>
                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={cn(
                            "flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-extrabold transition-all duration-300",
                            active ? "bg-brand text-white" : done ? "bg-mint text-emerald-700" : "border border-line bg-paper text-muted",
                          )}
                        >
                          {done ? <Check className="h-3.5 w-3.5" strokeWidth={3.4} /> : <Icon className="h-3.5 w-3.5" />}
                        </span>
                        <span className={cn("hidden text-[10.5px] font-extrabold sm:block", active ? "text-ink" : done ? "text-ink-soft" : "text-muted")}>{item.label}</span>
                      </div>
                      {index < STEPS.length - 1 ? (
                        <span className={cn("mx-2 h-[2px] min-w-3 flex-1 rounded-full transition-colors duration-500 sm:mx-3", done ? "bg-brand" : "bg-line")} aria-hidden="true" />
                      ) : null}
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
                <span
                  className="block h-full rounded-full bg-brand transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div key={step} className="animate-step-in">
                {step === 0 ? (
                  <div className="mt-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Full name" icon={UserRound} value={form.fullName} error={errors.fullName} valid={form.fullName.trim().length >= 3} onChange={(value) => patch({ fullName: value })} placeholder="e.g. Alex Morgan" autoComplete="name" />
                      <Field label="Email address" icon={Mail} type="email" value={form.email} error={errors.email} valid={/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())} onChange={(value) => patch({ email: value })} placeholder="you@store.com" autoComplete="email" />
                      <Field label="Phone number" icon={Phone} value={form.phone} error={errors.phone} valid={form.phone.replace(/[^0-9]/g, "").length >= 10} onChange={(value) => patch({ phone: value })} placeholder="+234 803 000 0000" autoComplete="tel" />
                      <div>
                        <span className="field-label !mb-1.5">Password</span>
                        <div className="relative">
                          <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                          <input
                            type={showPassword ? "text" : "password"}
                            value={form.password}
                            onChange={(event) => patch({ password: event.target.value })}
                            autoComplete="new-password"
                            placeholder="6+ characters"
                            className={cn(inputClass, "pr-11", errors.password && "!border-rose-300 !bg-rose-50/40")}
                            aria-label="Password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((current) => !current)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted transition-colors hover:bg-paper hover:text-ink"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        {form.password ? (
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className="flex flex-1 gap-1" aria-hidden="true">
                              {[0, 1, 2, 3].map((bar) => (
                                <span key={bar} className={cn("h-1 flex-1 rounded-full transition-colors duration-300", bar < strength ? strengthMeta.tone : "bg-line")} />
                              ))}
                            </span>
                            <span className={cn("text-[9.5px] font-extrabold", strengthMeta.text)}>{strengthMeta.label}</span>
                          </div>
                        ) : null}
                        {errors.password ? <span className="mt-1 block text-[10.5px] font-semibold text-rose-500">{errors.password}</span> : null}
                      </div>
                      <div>
                        <span className="field-label !mb-1.5">Confirm password</span>
                        <div className="relative">
                          <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
                          <input
                            type={showConfirm ? "text" : "password"}
                            value={form.confirmPassword}
                            onChange={(event) => patch({ confirmPassword: event.target.value })}
                            autoComplete="new-password"
                            className={cn(inputClass, "pr-11", errors.confirmPassword && "!border-rose-300 !bg-rose-50/40")}
                            aria-label="Confirm password"
                            placeholder="Repeat password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirm((current) => !current)}
                            aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                            className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted transition-colors hover:bg-paper hover:text-ink"
                          >
                            {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        {errors.confirmPassword ? (
                          <span className="mt-1 block text-[10.5px] font-semibold text-rose-500">{errors.confirmPassword}</span>
                        ) : form.confirmPassword && form.confirmPassword === form.password ? (
                          <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600"><Check className="h-3 w-3" strokeWidth={3.4} /> Passwords match</span>
                        ) : (
                          <span className="mt-1 block text-[10px] font-medium text-muted">Use 6+ characters with a number or symbol.</span>
                        )}
                      </div>
                      <div className="flex items-start gap-2.5 rounded-[20px] border border-brand/15 bg-lilac/45 px-4 py-3 text-[10.5px] leading-relaxed font-medium text-brand-deep sm:col-span-2">
                        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Your owner account signs you into your own store admin workspace and keeps your preferences separate from other sellers.
                      </div>
                    </div>
                  </div>
                ) : null}

                {step === 1 ? (
                  <div className="mt-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Store name" icon={Store} value={form.storeName} error={errors.storeName} valid={form.storeName.trim().length >= 3} onChange={(value) => { patch({ storeName: value, ...(handleTouched ? {} : { handle: slugifyHandle(value) }) }); }} placeholder="e.g. Alex's Yoka Store" />
                      <div>
                        <span className="field-label !mb-1.5">Store handle</span>
                        <span className={cn("flex h-[48px] items-center rounded-2xl border bg-paper/40 px-3.5 transition-colors duration-200 focus-within:border-brand/60 focus-within:bg-white focus-within:ring-4 focus-within:ring-brand/10", errors.handle ? "border-rose-300 bg-rose-50/40" : "border-line")}>
                          <span className="shrink-0 text-[10.5px] font-bold text-muted">yokamart.com/store/</span>
                          <input
                            value={form.handle}
                            onChange={(event) => { setHandleTouched(true); patch({ handle: slugifyHandle(event.target.value) }); }}
                            className="h-full min-w-0 flex-1 bg-transparent pl-1 text-[12px] font-extrabold text-ink outline-none"
                            aria-label="Store handle"
                          />
                        </span>
                        {errors.handle ? <span className="mt-1 block text-[10.5px] font-semibold text-rose-500">{errors.handle}</span> : <span className="mt-1 block text-[10px] font-medium text-muted">Lowercase letters, numbers and dashes.</span>}
                      </div>
                      <div>
                        <p className="field-label !mb-1.5">Store category</p>
                        <AdminSelect
                          ariaLabel="Store category"
                          value={form.category}
                          onChange={(value) => patch({ category: value })}
                          options={CATEGORIES.map((item) => ({ value: item, label: item }))}
                          className="[&>button]:!h-[48px] [&>button]:!rounded-2xl [&>button]:!py-2 [&>button]:text-[12.5px] [&>button]:font-semibold"
                        />
                      </div>
                      <div>
                        <p className="field-label !mb-1.5">Seller type</p>
                        <AdminSelect
                          ariaLabel="Seller type"
                          value={form.sellerType}
                          onChange={(value) => patch({ sellerType: value })}
                          options={SELLER_TYPES.map((item) => ({ value: item, label: item }))}
                          className="[&>button]:!h-[48px] [&>button]:!rounded-2xl [&>button]:!py-2 [&>button]:text-[12.5px] [&>button]:font-semibold"
                        />
                      </div>
                      <div>
                        <p className="field-label !mb-1.5">ID type</p>
                        <AdminSelect
                          ariaLabel="ID type"
                          value={form.idType}
                          onChange={(value) => patch({ idType: value })}
                          options={ID_TYPES.map((item) => ({ value: item, label: item }))}
                          className="[&>button]:!h-[48px] [&>button]:!rounded-2xl [&>button]:!py-2 [&>button]:text-[12.5px] [&>button]:font-semibold"
                        />
                      </div>
                      <Field label="ID number" icon={FileCheck2} value={form.idNumber} error={errors.idNumber} valid={form.idNumber.trim().length >= 6} onChange={(value) => patch({ idNumber: value })} placeholder="e.g. 12345678901" />
                    </div>

                    <div className="rounded-[24px] border border-line bg-paper/50 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 text-[12px] font-extrabold text-ink">
                            <BadgeCheck className="h-4 w-4 text-brand" /> Contact &amp; identity verification
                          </p>
                          <p className="mt-1 text-[10.5px] leading-relaxed font-medium text-muted">
                            We send a 6-digit code to {form.email || "your email"} and {form.phone || "your phone"}. Enter it to pass verification.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={sendCode}
                          className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-lilac px-3.5 py-2 text-[10.5px] font-extrabold text-brand-deep transition hover:bg-lilac/70"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          {sentCode ? "Resend code" : "Send verification code"}
                        </button>
                      </div>
                      {sentCode ? (
                        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-brand/15 bg-white px-3.5 py-2.5">
                          <span className="text-[10.5px] font-bold text-muted">Demo code</span>
                          <span className="rounded-lg bg-lilac px-2.5 py-1 font-mono text-[13px] font-extrabold tracking-[0.18em] text-brand-deep">{sentCode}</span>
                          <button type="button" onClick={useDemoCode} className="rounded-full border border-line bg-white px-3 py-1 text-[10px] font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand">
                            Use code
                          </button>
                          {codeVerified ? (
                            <span className="ml-auto inline-flex items-center gap-1 text-[10.5px] font-extrabold text-emerald-700"><Check className="h-3.5 w-3.5" strokeWidth={3} /> Email &amp; phone verified</span>
                          ) : null}
                        </div>
                      ) : null}
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <div className="grid min-w-0 flex-1 grid-cols-6 gap-2" role="group" aria-label="Verification code">
                          {otp.map((digit, index) => (
                            <input
                              key={index}
                              ref={(element) => { otpRefs.current[index] = element; }}
                              value={digit}
                              onChange={(event) => handleOtpChange(index, event.target.value)}
                              onKeyDown={(event) => handleOtpKeyDown(index, event)}
                              onFocus={(event) => event.target.select()}
                              inputMode="numeric"
                              autoComplete={index === 0 ? "one-time-code" : "off"}
                              maxLength={6}
                              aria-label={`Verification code digit ${index + 1}`}
                              className={cn(
                                "h-[50px] w-full min-w-0 rounded-2xl border-2 bg-white text-center font-mono text-[17px] font-extrabold text-ink transition-all duration-200 focus:outline-none",
                                codeVerified
                                  ? "border-emerald-300 bg-mint/50 text-emerald-700 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-500/15"
                                  : errors.verifyCode
                                    ? "border-rose-300 bg-rose-50/40 focus:border-rose-400 focus:ring-4 focus:ring-rose-500/15"
                                    : digit
                                      ? "border-brand/40 bg-lilac/30 focus:border-brand/60 focus:ring-4 focus:ring-brand/15"
                                      : "border-line focus:border-brand/50 focus:ring-4 focus:ring-brand/15",
                              )}
                            />
                          ))}
                        </div>
                        <span className={cn("inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-[10.5px] font-extrabold transition-colors duration-200", codeVerified ? "border-emerald-200 bg-mint text-emerald-700" : "border-line bg-white text-muted")}>
                          {codeVerified ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <ShieldCheck className="h-3.5 w-3.5" />}
                          {codeVerified ? "Verified" : "Pending verification"}
                        </span>
                      </div>
                      {errors.verifyCode ? <span className="mt-1.5 block text-[10.5px] font-semibold text-rose-500">{errors.verifyCode}</span> : null}
                    </div>
                  </div>
                ) : null}

                {step === 2 ? (
                  <div className="mt-5 space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-[22px] border border-line bg-paper/50 p-4">
                        <p className="flex items-center gap-2 text-[12px] font-extrabold text-ink"><ShieldCheck className="h-4 w-4 text-brand" /> Community guidelines</p>
                        <ul className="mt-2 space-y-1.5 text-[10.5px] leading-relaxed font-medium text-ink-soft/85">
                          <li>&bull; List only authentic, accurately described products.</li>
                          <li>&bull; Show clear prices, delivery fees and realistic handling times.</li>
                          <li>&bull; Treat customers and other sellers with respect.</li>
                          <li>&bull; Protect customer data and honour delivery and return promises.</li>
                        </ul>
                      </div>
                      <div className="rounded-[22px] border border-line bg-paper/50 p-4">
                        <p className="flex items-center gap-2 text-[12px] font-extrabold text-ink"><Rocket className="h-4 w-4 text-brand" /> Seller best practices</p>
                        <ul className="mt-2 space-y-1.5 text-[10.5px] leading-relaxed font-medium text-ink-soft/85">
                          <li>&bull; Complete your store profile, logo and support contacts.</li>
                          <li>&bull; Publish at least four products and enable two payment methods.</li>
                          <li>&bull; Configure delivery zones and pickup before launch.</li>
                          <li>&bull; Keep stock accurate and respond to orders quickly.</li>
                        </ul>
                      </div>
                    </div>
                    <div className="space-y-2.5">
                      {[
                        { key: "guidelines" as const, label: "I accept the YokaMart community guidelines", desc: "Authentic listings, clear pricing and respectful service.", error: errors.guidelines },
                        { key: "bestPractices" as const, label: "I agree to follow the seller best practices", desc: "Complete profile, quick dispatch and accurate stock.", error: errors.bestPractices },
                        { key: "terms" as const, label: "I accept the seller Terms & Conditions", desc: "The YokaMart seller agreement for your store.", error: errors.terms },
                        { key: "privacy" as const, label: "I accept the Privacy & Legal policy", desc: "How buyer and seller data is handled.", error: errors.privacy },
                      ].map((item) => {
                        const checked = agreed[item.key];
                        return (
                          <label
                            key={item.key}
                            className={cn(
                              "group flex cursor-pointer items-start gap-3 rounded-[20px] border p-3.5 transition-all duration-200",
                              checked ? "border-brand/45 bg-lilac/45" : "border-line bg-white hover:border-brand/30 hover:bg-paper/40",
                              item.error && !checked && "border-rose-300 bg-rose-50/30",
                            )}
                          >
                            <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(event) => { setAgreed((current) => ({ ...current, [item.key]: event.target.checked })); setErrors((current) => ({ ...current, [item.key]: "" })); }}
                                className="peer h-5 w-5 cursor-pointer appearance-none rounded-[7px] border-2 border-line bg-white transition-all duration-200 checked:border-brand checked:bg-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
                                aria-label={item.label}
                              />
                              <Check className="pointer-events-none absolute h-3 w-3 text-white opacity-0 transition-opacity duration-150 peer-checked:opacity-100" strokeWidth={3.8} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[12px] leading-snug font-extrabold text-ink">{item.label}</span>
                              <span className="mt-0.5 block text-[10px] leading-relaxed font-medium text-muted">{item.desc}</span>
                              {item.error ? <span className="mt-1 block text-[10.5px] font-semibold text-rose-500">{item.error}</span> : null}
                            </span>
                            <span
                              className={cn(
                                "mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[8.5px] font-extrabold tracking-[0.06em] uppercase transition-colors duration-200",
                                checked ? "bg-brand/10 text-brand" : "bg-paper text-muted",
                              )}
                            >
                              {checked ? <><Check className="h-2.5 w-2.5" strokeWidth={3.6} /> Accepted</> : "Required"}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <p className="flex items-start gap-2 rounded-2xl bg-paper px-3.5 py-3 text-[10.5px] leading-relaxed font-medium text-muted">
                      <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                      This is a demo registration — your details, guidelines acceptance and workspace preferences are saved locally in this browser.
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
                {step > 0 ? (
                  <button type="button" onClick={back} disabled={submitting} className="inline-flex h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-line bg-white px-5 text-xs font-extrabold text-ink-soft transition hover:border-brand/30 hover:text-brand disabled:opacity-50">
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </button>
                ) : (
                  <span className="hidden text-[10.5px] font-semibold text-muted sm:inline-flex sm:items-center sm:gap-1.5">
                    <LockKeyhole className="h-3.5 w-3.5 text-brand" /> Secure demo onboarding
                  </span>
                )}
                {step < STEPS.length - 1 ? (
                  <button type="button" onClick={next} className="btn-solid inline-flex h-[46px] items-center justify-center gap-2 rounded-2xl px-6 text-xs font-extrabold text-white transition hover:brightness-105">
                    Continue: {STEPS[step + 1].label}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={submit}
                    disabled={submitting}
                    className="btn-solid inline-flex h-[46px] items-center justify-center gap-2 rounded-2xl px-6 text-xs font-extrabold text-white transition hover:brightness-105 disabled:opacity-80"
                  >
                    {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <BadgeCheck className="h-4 w-4" />}
                    {submitting ? "Verifying & creating workspace…" : "Complete registration"}
                  </button>
                )}
              </div>
            </section>
          </div>
        </div>

        <p className="mx-auto mt-4 flex max-w-3xl flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-[10px] font-semibold text-muted">
          <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-brand" /> Nigerian seller onboarding</span>
          <span>&middot;</span> Identity &amp; contact verification required
          <span>&middot;</span>{" "}
          <Link href="/terms" className="font-extrabold text-brand underline decoration-brand/30 underline-offset-2">Seller terms</Link>
        </p>
      </main>
    </div>
  );
}

function Field({
  label,
  icon: Icon,
  value,
  onChange,
  error,
  valid,
  type = "text",
  placeholder,
  autoComplete,
}: {
  label: string;
  icon: typeof UserRound;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  valid?: boolean;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="field-label !mb-1.5">{label}</span>
      <span className="relative block">
        <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-label={label}
          className={cn(inputClass, "pr-9", error && "!border-rose-300 !bg-rose-50/40")}
        />
        {valid && !error ? (
          <Check className="pointer-events-none absolute top-1/2 right-3.5 h-3.5 w-3.5 -translate-y-1/2 text-emerald-500" strokeWidth={3.2} />
        ) : null}
      </span>
      {error ? <span className="mt-1 block text-[10.5px] font-semibold text-rose-500">{error}</span> : null}
    </label>
  );
}
