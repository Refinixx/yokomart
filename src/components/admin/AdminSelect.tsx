"use client";

/* eslint-disable react-hooks/set-state-in-effect -- dropdown panel position is measured from the trigger when it opens */

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/format";

export interface AdminSelectOption {
  value: string;
  label: string;
  group?: string;
  description?: string;
}

interface AdminSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: AdminSelectOption[];
  ariaLabel: string;
  id?: string;
  variant?: "field" | "pill";
  size?: "sm" | "md";
  className?: string;
  align?: "left" | "right";
  disabled?: boolean;
  searchable?: boolean;
  placeholder?: string;
}

interface PanelPosition {
  placement: "bottom" | "top";
  left: number;
  width: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
}

/** Modern custom select shared across Merchant Studio — filters, forms, settings and order panels. */
export default function AdminSelect({
  value,
  onChange,
  options,
  ariaLabel,
  id,
  variant = "field",
  size = "md",
  className,
  align = "left",
  disabled = false,
  searchable = false,
  placeholder = "Select…",
}: AdminSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState<PanelPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const generatedId = useId();
  const selectId = id ?? `admin-select-${generatedId.replace(/:/g, "")}`;

  const selected = options.find((option) => option.value === value) ?? null;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((option) => `${option.label} ${option.description ?? ""}`.toLowerCase().includes(q));
  }, [options, query]);
  const showSearch = searchable || options.length > 9;
  const optionsKey = useMemo(() => options.map((option) => `${option.group ?? ""}:${option.value}`).join("|"), [options]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = variant === "pill" ? Math.min(Math.max(rect.width, 204), Math.min(300, vw - 24)) : Math.min(rect.width, vw - 24);
    let left = align === "right" ? rect.right - width : rect.left;
    left = Math.min(Math.max(12, left), Math.max(12, vw - width - 12));
    const below = vh - rect.bottom - 12;
    const above = rect.top - 12;
    const placement: PanelPosition["placement"] = below >= 190 || below >= above ? "bottom" : "top";
    const maxHeight = Math.max(160, Math.min(310, placement === "bottom" ? below : above));
    setPosition(
      placement === "bottom"
        ? { placement, left, width, maxHeight, top: rect.bottom + 7 }
        : { placement, left, width, maxHeight, bottom: vh - rect.top + 7 },
    );
  }, [align, variant]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onReflow = () => updatePosition();
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    window.addEventListener("scroll", onReflow, true);
    window.addEventListener("resize", onReflow);
    const focusTimer = window.setTimeout(() => {
      if (showSearch) searchRef.current?.focus();
      else panelRef.current?.focus();
    }, 40);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      window.removeEventListener("scroll", onReflow, true);
      window.removeEventListener("resize", onReflow);
      window.clearTimeout(focusTimer);
    };
  }, [open, updatePosition, showSearch]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    document.getElementById(`${selectId}-opt-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, selectId]);

  const openPanel = () => {
    if (disabled) return;
    setQuery("");
    const index = options.findIndex((option) => option.value === value);
    setActiveIndex(index >= 0 ? index : -1);
    setOpen(true);
  };

  const closePanel = (restoreFocus = false) => {
    setOpen(false);
    setQuery("");
    setActiveIndex(-1);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const pick = (option: AdminSelectOption) => {
    onChange(option.value);
    closePanel(true);
  };

  const onTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) {
        if (showSearch) searchRef.current?.focus();
        else panelRef.current?.focus();
      } else {
        openPanel();
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closePanel();
    }
  };

  const onPanelKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (filtered.length === 0 ? -1 : (current + 1) % filtered.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => (filtered.length === 0 ? -1 : (current - 1 + filtered.length) % filtered.length));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = filtered[activeIndex] ?? (filtered.length === 1 ? filtered[0] : null);
      if (option) pick(option);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closePanel(true);
    } else if (event.key === "Tab") {
      closePanel();
    }
  };

  return (
    <div className={cn(variant === "field" ? "w-full" : "relative shrink-0", className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-controls={`${selectId}-panel`}
        onClick={() => (open ? closePanel() : openPanel())}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          "flex w-full items-center justify-between gap-2 text-left transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50",
          variant === "pill"
            ? cn(
                "inline-flex w-auto items-center rounded-full border bg-white font-bold whitespace-nowrap",
                size === "sm" ? "px-3 py-1.5 text-[10.5px]" : "px-3.5 py-2 text-[11.5px]",
                open ? "border-brand/40 bg-lilac/30 text-brand-deep" : "border-line text-ink-soft hover:border-brand/30 hover:text-brand",
              )
            : cn(
                "rounded-xl border bg-white font-semibold text-ink",
                size === "sm" ? "px-2.5 py-2 text-[12px]" : "px-3 py-2.5 text-[12.5px]",
                open ? "border-brand/50 ring-4 ring-brand/10" : "border-line hover:border-brand/35",
              ),
        )}
      >
        <span className={cn("min-w-0 flex-1 truncate", variant === "pill" && "whitespace-nowrap")}>
          {selected ? selected.label : <span className="text-muted">{placeholder}</span>}
        </span>
        <ChevronDown
          className={cn(
            "shrink-0 transition-transform duration-200",
            size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4",
            variant === "pill" ? "text-muted" : "text-muted",
            open && "rotate-180 text-brand",
          )}
        />
      </button>

      {open && position && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={panelRef}
              id={`${selectId}-panel`}
              role="listbox"
              aria-label={ariaLabel}
              tabIndex={-1}
              onKeyDown={onPanelKeyDown}
              className="animate-delivery-pop fixed z-[420] flex flex-col overflow-hidden rounded-[18px] border border-line bg-white shadow-[0_26px_60px_-24px_rgba(25,18,72,0.42)] outline-none"
              style={{
                top: position.top,
                bottom: position.bottom,
                left: position.left,
                width: position.width,
                maxHeight: position.maxHeight,
              }}
            >
              {showSearch ? (
                <div className="shrink-0 border-b border-line px-2.5 pt-2.5 pb-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                    <input
                      ref={searchRef}
                      value={query}
                      onChange={(event) => {
                        setQuery(event.target.value);
                        setActiveIndex(0);
                      }}
                      placeholder="Search options…"
                      aria-label={`Search ${ariaLabel}`}
                      className="field !w-full !rounded-xl !bg-paper !py-1.5 !pr-7 !pl-7 text-[11.5px] font-semibold"
                    />
                    {query ? (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery("");
                          setActiveIndex(-1);
                          searchRef.current?.focus();
                        }}
                        aria-label="Clear search"
                        className="absolute top-1/2 right-2 flex h-4.5 w-4.5 -translate-y-1/2 items-center justify-center rounded-full bg-white text-muted transition-colors duration-200 hover:text-ink"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
                {filtered.length === 0 ? (
                  <p className="px-3 py-5 text-center text-[11px] font-semibold text-muted">No matching options</p>
                ) : (
                  filtered.map((option, index) => {
                    const isSelected = option.value === value;
                    const isActive = index === activeIndex;
                    const showGroup = Boolean(option.group && (index === 0 || filtered[index - 1]?.group !== option.group));
                    return (
                      <div key={`${option.group ?? ""}-${option.value}`}>
                        {showGroup ? (
                          <p className="px-2.5 pt-2 pb-1 text-[9px] font-extrabold tracking-[0.12em] text-muted uppercase">
                            {option.group}
                          </p>
                        ) : null}
                        <button
                          id={`${selectId}-opt-${index}`}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          tabIndex={-1}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => pick(option)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left font-bold transition-colors duration-150",
                            size === "sm" || variant === "pill" ? "text-[11.5px]" : "text-[12px]",
                            isSelected
                              ? "bg-lilac text-brand-deep"
                              : isActive
                                ? "bg-paper text-ink"
                                : "text-ink-soft hover:bg-paper hover:text-ink",
                          )}
                        >
                          <span className="min-w-0">
                            <span className="block truncate">{option.label}</span>
                            {option.description ? (
                              <span className="mt-0.5 block text-[10px] font-medium text-muted">{option.description}</span>
                            ) : null}
                          </span>
                          {isSelected ? <Check className="h-3.5 w-3.5 shrink-0 text-brand" strokeWidth={3} /> : null}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
