"use client";

import { cn } from "@/lib/format";

export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-brand" : "bg-[#dcd8e8]",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition",
          checked ? "left-[22px]" : "left-0.5",
        )}
      />
    </button>
  );
}

export function DeltaBadge({ value, positive = true }: { value: string; positive?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10.5px] font-extrabold",
        positive ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600",
      )}
    >
      <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" fill="none" aria-hidden="true">
        <path
          d={positive ? "M5 8.5V1.5M5 1.5 2 4.5M5 1.5l3 3" : "M5 1.5v7M5 8.5l-3-3M5 8.5l3-3"}
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {value}
    </span>
  );
}

export function AdminCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-[26px] border border-[#efede6] bg-white p-5 shadow-[0_26px_55px_-42px_rgba(40,34,24,0.45)] md:p-6",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-[16px] font-extrabold tracking-[-0.02em] text-ink">{title}</h2>
        {subtitle ? <p className="mt-1 text-xs font-medium text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
