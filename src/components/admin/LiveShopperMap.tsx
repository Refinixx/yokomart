"use client";

import { useMemo, useRef, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { LiveSession, ShopperLocation } from "@/lib/analytics-types";
import { money } from "@/lib/format";

const LAT_TOP = 84;
const LAT_BOTTOM = -58;

function project(location: ShopperLocation): { x: number; y: number } {
  const x = ((location.lng + 180) / 360) * 100;
  const y = ((LAT_TOP - Math.max(LAT_BOTTOM, Math.min(LAT_TOP, location.lat))) / (LAT_TOP - LAT_BOTTOM)) * 100;
  return { x, y };
}

interface MapPoint {
  key: string;
  location: ShopperLocation;
  sessions: LiveSession[];
  x: number;
  y: number;
}

function clampPan(zoom: number, pan: { x: number; y: number }): { x: number; y: number } {
  const limitX = (zoom - 1) * 50;
  const limitY = (zoom - 1) * 32;
  return {
    x: Math.max(-limitX, Math.min(limitX, pan.x)),
    y: Math.max(-limitY, Math.min(limitY, pan.y)),
  };
}

/**
 * Interactive live shopper map — light world silhouette with animated blue
 * location bubbles (sized by shopper count), hover/click details, drag-to-pan
 * and zoom controls.
 */
export default function LiveShopperMap({ sessions }: { sessions: LiveSession[] }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [pinnedKey, setPinnedKey] = useState<string | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);

  const points = useMemo<MapPoint[]>(() => {
    const grouped = new Map<string, LiveSession[]>();
    for (const session of sessions) {
      const location = session.location;
      const key = `${location.city}|${location.country}`;
      const list = grouped.get(key);
      if (list) list.push(session);
      else grouped.set(key, [session]);
    }
    return Array.from(grouped.entries())
      .map(([key, list]) => {
        const { x, y } = project(list[0].location);
        return { key, location: list[0].location, sessions: list, x, y };
      })
      .sort((a, b) => b.sessions.length - a.sessions.length);
  }, [sessions]);

  const activeKey = hoverKey ?? pinnedKey;
  const activePoint = points.find((point) => point.key === activeKey) ?? null;

  const changeZoom = (nextZoom: number) => {
    const clamped = Math.max(1, Math.min(4, nextZoom));
    setZoom(clamped);
    setPan(clamped === 1 ? { x: 0, y: 0 } : clampPan(clamped, pan));
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setPinnedKey(null);
    setHoverKey(null);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    if ((event.target as HTMLElement).closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { startX: event.clientX, startY: event.clientY, panX: pan.x, panY: pan.y };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = ((event.clientX - drag.startX) / rect.width) * 100 * zoom;
    const dy = ((event.clientY - drag.startY) / rect.height) * 100 * zoom;
    setPan(clampPan(zoom, { x: drag.panX + dx, y: drag.panY + dy }));
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  return (
    <section aria-label="Live shopper locations">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-[13px] font-extrabold tracking-[-0.01em] text-ink">Shopper locations</h3>
          <p className="mt-0.5 text-[10.5px] font-medium text-muted">
            Live visitors by city &middot; hover or click a dot to inspect
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper/50 px-2.5 py-1 text-[9.5px] font-extrabold text-ink-soft">
          <span className="h-1.5 w-1.5 rounded-full bg-[#4285f4]" />
          {points.length} {points.length === 1 ? "location" : "locations"} &middot; {sessions.length} live
        </span>
      </div>

      <div
        className="relative w-full touch-none overflow-hidden rounded-[18px] border border-[#e4e8f0] bg-[#fbfcff] select-none"
        style={{ aspectRatio: "2 / 1", cursor: zoom > 1 ? "grab" : "default" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClick={() => {
          setPinnedKey(null);
          setHoverKey(null);
        }}
      >
        <div
          className="absolute inset-0 origin-center transition-transform duration-200 ease-out"
          style={{ transform: `translate(${pan.x}%, ${pan.y}%) scale(${zoom})` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/analytics-world-map.svg"
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
          />

          {points.map((point, index) => {
            const diameter = 20 + Math.min(28, (point.sessions.length - 1) * 8);
            const active = activeKey === point.key;
            return (
              <button
                key={point.key}
                type="button"
                data-map-dot="true"
                aria-label={`${point.location.city}, ${point.location.country}: ${point.sessions.length} live ${point.sessions.length === 1 ? "shopper" : "shoppers"}`}
                onMouseEnter={() => setHoverKey(point.key)}
                onMouseLeave={() => setHoverKey((current) => (current === point.key ? null : current))}
                onFocus={() => setHoverKey(point.key)}
                onBlur={() => setHoverKey((current) => (current === point.key ? null : current))}
                onClick={(event) => {
                  event.stopPropagation();
                  setPinnedKey((current) => (current === point.key ? null : point.key));
                }}
                className="absolute z-10 flex items-center justify-center rounded-full outline-none"
                style={{
                  left: `${point.x}%`,
                  top: `${point.y}%`,
                  width: diameter,
                  height: diameter,
                  transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                }}
              >
                <span
                  className="absolute inset-0 animate-ping rounded-full bg-[#4285f4]/30 [animation-duration:2.6s]"
                  style={{ animationDelay: `${(index % 5) * 0.35}s` }}
                  aria-hidden="true"
                />
                <span
                  className="relative rounded-full border border-white/70 bg-[#4285f4]/85 transition-transform duration-200"
                  style={{
                    width: diameter * 0.72,
                    height: diameter * 0.72,
                    transform: active ? "scale(1.18)" : undefined,
                    boxShadow: active ? "0 0 0 5px rgba(66,133,244,0.18)" : undefined,
                  }}
                  aria-hidden="true"
                />
              </button>
            );
          })}

          {activePoint ? (
            <div
              className="pointer-events-none absolute z-20 w-[212px] rounded-[14px] border border-[#e4e8f0] bg-white p-3 text-left shadow-[0_18px_36px_-18px_rgba(24,38,72,0.45)]"
              style={{
                left: `${Math.min(78, Math.max(22, activePoint.x))}%`,
                top: `${activePoint.y}%`,
                transform: `translate(-50%, ${activePoint.y < 34 ? "18px" : "calc(-100% - 16px)"}) scale(${1 / zoom})`,
                transformOrigin: activePoint.y < 34 ? "top center" : "bottom center",
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] font-extrabold text-ink">{activePoint.location.city}</p>
                  <p className="truncate text-[9.5px] font-semibold text-muted">{activePoint.location.country}</p>
                </div>
                <span className="rounded-full bg-[#e8f0fe] px-2 py-0.5 text-[9px] font-extrabold text-[#1a73e8]">
                  {activePoint.sessions.length} live
                </span>
              </div>
              <div className="mt-2 space-y-1.5 border-t border-line pt-2">
                {activePoint.sessions.slice(0, 2).map((session) => (
                  <div key={session.sessionId} className="flex items-center justify-between gap-2 text-[9.5px]">
                    <span className="min-w-0 truncate font-bold text-ink-soft">{session.currentPath}</span>
                    <span className="shrink-0 font-extrabold text-ink">
                      {session.cartValue > 0 ? money(session.cartValue) : session.status === "IN_CHECKOUT" ? "Checkout" : "Browsing"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {points.length === 0 ? (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <span className="rounded-full border border-line bg-white/90 px-3.5 py-1.5 text-[10px] font-bold text-muted backdrop-blur">
              No live shoppers to map yet
            </span>
          </div>
        ) : null}

        <div className="absolute right-3 bottom-3 z-30 flex flex-col overflow-hidden rounded-lg border border-[#dadce0] bg-white shadow-[0_2px_6px_rgba(60,64,67,0.18)]">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={(event) => {
              event.stopPropagation();
              changeZoom(zoom + 1);
            }}
            className="flex h-8 w-8 items-center justify-center text-[#5f6368] transition-colors hover:bg-[#f1f3f4]"
          >
            <Plus className="h-4 w-4" />
          </button>
          <span className="h-px bg-[#e8eaed]" aria-hidden="true" />
          <button
            type="button"
            aria-label="Zoom out"
            disabled={zoom <= 1}
            onClick={(event) => {
              event.stopPropagation();
              changeZoom(zoom - 1);
            }}
            className="flex h-8 w-8 items-center justify-center text-[#5f6368] transition-colors hover:bg-[#f1f3f4] disabled:cursor-default disabled:opacity-35"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>

        {zoom > 1 || pan.x !== 0 || pan.y !== 0 ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              resetView();
            }}
            className="absolute bottom-3 left-3 z-30 inline-flex items-center gap-1.5 rounded-lg border border-[#dadce0] bg-white px-2.5 py-1.5 text-[9.5px] font-extrabold text-[#5f6368] transition-colors hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" /> Reset map
          </button>
        ) : null}

        <span className="pointer-events-none absolute bottom-2 left-1/2 z-20 hidden -translate-x-1/2 text-[8.5px] font-semibold text-[#9aa0a6] sm:block">
          Live demo geolocation
        </span>
      </div>
    </section>
  );
}
