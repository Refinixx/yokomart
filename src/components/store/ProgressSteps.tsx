"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/format";

export interface ProgressStep {
  label: string;
  hint?: string;
}

interface ProgressStepsProps {
  steps: ProgressStep[];
  /** Index of the active/current step. Pass steps.length or allDone for fully completed flows. */
  current: number;
  allDone?: boolean;
  onStepClick?: (index: number) => void;
  showCheck?: boolean;
  className?: string;
}

/**
 * Shared progress stepper used by checkout, the cart page and order tracking.
 * Solid purple numbered circles, a smooth animated connector and tidy labels underneath.
 */
export default function ProgressSteps({ steps, current, allDone = false, onStepClick, showCheck = false, className }: ProgressStepsProps) {
  const total = steps.length;
  const fillPercent = allDone ? 100 : Math.max(0, Math.min(100, (current / Math.max(1, total - 1)) * 100));

  return (
    <div className={cn("w-full", className)}>
      <div className="relative">
        <div
          className="absolute top-[15px] h-[2.5px] rounded-full bg-[#e7e2f4]"
          style={{ left: `${50 / total}%`, right: `${50 / total}%` }}
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${fillPercent}%` }}
          />
        </div>
        <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
          {steps.map((step, index) => {
            const isDone = allDone || index < current;
            const isActive = !allDone && index === current;
            const clickable = Boolean(onStepClick && (isDone || index < current));
            return (
              <li key={step.label} className="flex flex-col items-center px-1 text-center">
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && onStepClick?.(index)}
                  aria-current={isActive ? "step" : undefined}
                  aria-label={`Step ${index + 1}: ${step.label}${isDone ? " (completed)" : ""}`}
                  className={cn(
                    "group flex flex-col items-center gap-2.5 rounded-2xl outline-none",
                    clickable && "cursor-pointer",
                  )}
                >
                  <span
                    className={cn(
                      "relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-[11.5px] font-extrabold transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                      isDone
                        ? "bg-brand text-white shadow-[0_8px_18px_-10px_rgba(35,25,90,0.55)]"
                        : isActive
                          ? "scale-105 bg-brand text-white ring-4 ring-brand/15"
                          : "bg-[#ebe6f8] text-[#9a90c0]",
                      clickable && "group-hover:brightness-110",
                    )}
                  >
                    {showCheck && isDone ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index + 1}
                  </span>
                  <span className="flex flex-col items-center gap-0.5">
                    <span
                      className={cn(
                        "text-[11px] leading-tight font-bold md:text-xs",
                        isDone || isActive ? "text-ink" : "text-muted",
                        isActive && "font-extrabold",
                      )}
                    >
                      {step.label}
                    </span>
                    {step.hint ? (
                      <span className={cn("hidden text-[9.5px] leading-tight font-semibold sm:block", isDone ? "text-brand-deep" : "text-muted")}>
                        {step.hint}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
