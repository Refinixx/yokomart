"use client";

import { useState } from "react";
import { Check, Download, LoaderCircle } from "lucide-react";
import { usePwa } from "@/components/providers/PwaProvider";
import { cn } from "@/lib/format";

type InstallButtonVariant = "header" | "mobile" | "primary" | "outline" | "menu" | "footer";

const STYLES: Record<InstallButtonVariant, string> = {
  header:
    "inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[11.5px] font-extrabold text-ink transition-colors duration-200 hover:border-brand/30 hover:text-brand disabled:opacity-70",
  mobile:
    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink transition active:scale-95 disabled:opacity-70",
  primary:
    "gradient-brand inline-flex h-[52px] items-center justify-center gap-2 rounded-2xl px-6 text-[13px] font-extrabold text-white transition duration-200 hover:brightness-105 active:scale-[0.992] disabled:opacity-75",
  outline:
    "inline-flex h-[52px] items-center justify-center gap-2 rounded-2xl border border-line bg-white px-6 text-[13px] font-extrabold text-ink transition-colors duration-200 hover:border-brand/30 hover:text-brand disabled:opacity-70",
  menu:
    "flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[12.5px] font-semibold text-ink-soft transition hover:bg-paper hover:text-ink disabled:opacity-70",
  footer: "inline-flex items-center gap-1.5 text-left transition-colors duration-200 hover:text-white disabled:opacity-70",
};

export default function InstallAppButton({
  variant = "header",
  label = "Install app",
  iconOnly = false,
  onClick,
  className,
}: {
  variant?: InstallButtonVariant;
  label?: string;
  iconOnly?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  const { isInstalled, promptInstall } = usePwa();
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    onClick?.();
    if (isInstalled || busy) return;
    setBusy(true);
    try {
      await promptInstall();
    } finally {
      setBusy(false);
    }
  };

  const text = isInstalled ? (variant === "header" || variant === "mobile" ? "Installed" : "App installed") : label;
  const icon = busy ? (
    <LoaderCircle className="h-4 w-4 shrink-0 animate-spin" />
  ) : isInstalled ? (
    <Check className="h-4 w-4 shrink-0" strokeWidth={3} />
  ) : (
    <Download className="h-4 w-4 shrink-0" />
  );

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-label={isInstalled ? "YokaMart app installed" : label}
      aria-disabled={isInstalled}
      title={isInstalled ? "YokaMart app is installed" : label}
      className={cn(STYLES[variant], className)}
    >
      {icon}
      {!iconOnly ? <span>{text}</span> : null}
    </button>
  );
}
