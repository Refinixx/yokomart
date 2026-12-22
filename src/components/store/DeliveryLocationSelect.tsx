"use client";

/* eslint-disable react-hooks/set-state-in-effect -- listbox position is measured from the trigger when it opens */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import { cn, money } from "@/lib/format";
import { getZonePricing } from "@/lib/delivery";
import { useStore } from "@/components/providers/StoreProvider";
import { getStateByCode, statesByZone, zoneForState } from "@/lib/nigeria";
import { useCurrency } from "@/lib/use-currency";

interface DeliveryLocationSelectProps {
  id?: string;
  value: string;
  onChange: (code: string) => void;
  label?: string;
  compact?: boolean;
  align?: "left" | "right";
  className?: string;
}

interface PanelPosition {
  placement: "bottom" | "top";
  left: number;
  width: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
}

/**
 * Premium zone-aware delivery location picker used on the cart page, cart drawer and checkout.
 * Groups Nigeria's 36 states + FCT by INEC geopolitical zone with live zone fees in the active currency.
 */
export default function DeliveryLocationSelect({
  id = "delivery-state",
  value,
  onChange,
  label,
  compact = false,
  align = "left",
  className,
}: DeliveryLocationSelectProps) {
  useCurrency();
  const { deliverySettings } = useStore();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState<PanelPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selectedState = getStateByCode(value);
  const selectedZone = zoneForState(value);
  const selectedPricing = getZonePricing(deliverySettings, selectedZone.id);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return statesByZone()
      .map(({ zone, states }) => ({
        zone,
        states: q ? states.filter((state) => state.name.toLowerCase().includes(q)) : states,
      }))
      .filter((group) => group.states.length > 0);
  }, [query]);

  const flatStates = useMemo(() => groups.flatMap((group) => group.states), [groups]);
  const indexByCode = useMemo(() => new Map(flatStates.map((state, index) => [state.code, index])), [flatStates]);
  const totalStates = 37;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(Math.max(rect.width, 310), Math.min(390, vw - 24));
    let left = align === "right" ? rect.right - width : rect.left;
    left = Math.min(Math.max(12, left), vw - width - 12);
    const below = vh - rect.bottom - 12;
    const above = rect.top - 12;
    const placement: PanelPosition["placement"] = below >= 290 || below >= above ? "bottom" : "top";
    const maxHeight = Math.max(230, Math.min(430, placement === "bottom" ? below : above));
    setPosition(
      placement === "bottom"
        ? { placement, left, width, maxHeight, top: rect.bottom + 8 }
        : { placement, left, width, maxHeight, bottom: vh - rect.top + 8 },
    );
  }, [align]);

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
    const focusTimer = window.setTimeout(() => searchRef.current?.focus(), 40);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      window.removeEventListener("scroll", onReflow, true);
      window.removeEventListener("resize", onReflow);
      window.clearTimeout(focusTimer);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const state = flatStates[activeIndex];
    if (!state) return;
    document.getElementById(`${id}-opt-${state.code}`)?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, flatStates, id]);

  const openPanel = () => {
    setQuery("");
    const currentIndex = statesByZone()
      .flatMap((group) => group.states)
      .findIndex((state) => state.code === value);
    setActiveIndex(currentIndex);
    setOpen(true);
  };

  const closePanel = (restoreFocus = false) => {
    setOpen(false);
    setQuery("");
    setActiveIndex(-1);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const selectState = (code: string) => {
    onChange(code);
    closePanel(true);
  };

  const onTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) {
        searchRef.current?.focus();
      } else {
        openPanel();
      }
    } else if (event.key === "Escape") {
      closePanel();
    }
  };

  const onSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (flatStates.length === 0 ? -1 : (current + 1) % flatStates.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => (flatStates.length === 0 ? -1 : (current - 1 + flatStates.length) % flatStates.length));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const pick = flatStates[activeIndex] ?? (flatStates.length === 1 ? flatStates[0] : null);
      if (pick) selectState(pick.code);
    } else if (event.key === "Escape") {
      event.preventDefault();
      closePanel(true);
    } else if (event.key === "Tab") {
      closePanel();
    }
  };

  return (
    <div className={cn("relative", className)}>
      {label ? <span className="field-label">{label}</span> : null}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => (open ? closePanel() : openPanel())}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-2xl border bg-white text-left transition-all duration-200",
          compact ? "px-2.5 py-2" : "px-3 py-2.5",
          open ? "border-brand/50 ring-4 ring-brand/10" : "border-line hover:border-brand/35",
        )}
      >
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-xl bg-lilac text-brand-deep transition-colors duration-200",
            compact ? "h-7 w-7" : "h-9 w-9",
            open && "bg-brand text-white",
          )}
        >
          <MapPin className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate font-extrabold text-ink", compact ? "text-[11.5px]" : "text-[12.5px]")}>
            {selectedState.name}
          </span>
          <span className={cn("mt-0.5 flex items-center gap-1.5 truncate font-semibold text-muted", compact ? "text-[9.5px]" : "text-[10.5px]")}>
            {selectedZone.name} zone <span className="text-muted/50">·</span> {money(selectedPricing.standardFee)} standard
          </span>
        </span>
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full bg-paper text-muted transition-all duration-200",
            compact ? "h-5 w-5" : "h-6 w-6",
            open && "rotate-180 bg-lilac text-brand-deep",
          )}
        >
          <ChevronDown className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
        </span>
      </button>

      {open && position && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={panelRef}
              id={`${id}-panel`}
              role="listbox"
              aria-label="Delivery location"
              className="animate-delivery-pop fixed z-[400] flex flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_30px_70px_-28px_rgba(25,18,72,0.45)]"
              style={{
                top: position.top,
                bottom: position.bottom,
                left: position.left,
                width: position.width,
                maxHeight: position.maxHeight,
              }}
            >
              <div className="shrink-0 border-b border-line bg-white px-3 pt-3 pb-2.5">
                <div className="flex items-center justify-between gap-2 px-1 pb-2">
                  <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">Choose delivery state</p>
                  <span className="rounded-full bg-paper px-2 py-0.5 text-[9.5px] font-extrabold text-muted">
                    {query.trim() ? `${flatStates.length} of ${totalStates}` : `${totalStates} states + FCT`}
                  </span>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                  <input
                    ref={searchRef}
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setActiveIndex(0);
                    }}
                    onKeyDown={onSearchKeyDown}
                    placeholder="Search state or FCT…"
                    aria-label="Search delivery state"
                    aria-controls={`${id}-panel`}
                    className="field !w-full !rounded-xl !bg-paper !py-2 !pr-8 !pl-8 text-[11.5px] font-semibold"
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
                      className="absolute top-1/2 right-2.5 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-white text-muted transition-colors duration-200 hover:text-ink"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>
              </div>

              <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2">
                {groups.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <p className="text-xs font-extrabold text-ink">No matching state</p>
                    <p className="mt-1 text-[10.5px] font-medium text-muted">Try a different spelling or clear the search.</p>
                  </div>
                ) : (
                  groups.map(({ zone, states }) => {
                    const pricing = getZonePricing(deliverySettings, zone.id);
                    return (
                    <div key={zone.id} role="group" aria-label={`${zone.name} zone`} className="mb-1 last:mb-0">
                      <div className="flex items-center justify-between gap-2 px-2 pt-2 pb-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.09em] text-ink-soft uppercase">
                          <span className="flex h-4 min-w-4 items-center justify-center rounded-md bg-lilac px-1 text-[8px] font-extrabold tracking-normal text-brand-deep">
                            {zone.short}
                          </span>
                          {zone.name}
                        </span>
                        <span className="shrink-0 rounded-full bg-paper px-2 py-0.5 text-[9.5px] font-extrabold whitespace-nowrap text-muted">
                          {money(pricing.standardFee)} standard
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-0.5">
                        {states.map((state) => {
                          const index = indexByCode.get(state.code) ?? 0;
                          const selected = state.code === value;
                          const active = index === activeIndex;
                          return (
                            <button
                              key={state.code}
                              id={`${id}-opt-${state.code}`}
                              type="button"
                              role="option"
                              aria-selected={selected}
                              tabIndex={-1}
                              onMouseEnter={() => setActiveIndex(index)}
                              onClick={() => selectState(state.code)}
                              className={cn(
                                "flex w-full items-center justify-between gap-1.5 rounded-xl px-2.5 py-2 text-left text-[11.5px] font-bold transition-colors duration-150",
                                selected
                                  ? "bg-lilac text-brand-deep"
                                  : active
                                    ? "bg-paper text-ink"
                                    : "text-ink-soft hover:bg-paper hover:text-ink",
                              )}
                            >
                              <span className="truncate">{state.name}</span>
                              {selected ? <Check className="h-3.5 w-3.5 shrink-0 text-brand" strokeWidth={3} /> : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    );
                  })
                )}
              </div>

              <div className="shrink-0 border-t border-line bg-paper/60 px-3.5 py-2.5 text-[9.5px] leading-relaxed font-medium text-muted">
                Fees follow Nigeria&apos;s INEC geopolitical zones and are managed in Merchant Studio. Pickup is free in Lagos.
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
