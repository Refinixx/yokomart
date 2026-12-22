"use client";

import { useMemo, useState } from "react";
import { REVENUE_SERIES, type RangeKey } from "@/lib/admin-data";
import { cn, money, whole } from "@/lib/format";

import { useCurrency } from "@/lib/use-currency";
const RANGES: RangeKey[] = ["7D", "30D", "90D"];
const W = 720;
const H = 220;
const TOP = 16;
const BOTTOM = 14;

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length < 2) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export default function RevenueChart({
  range,
  onRangeChange,
}: {
  range: RangeKey;
  onRangeChange: (range: RangeKey) => void;
}) {
  useCurrency();
  const [hovered, setHovered] = useState<number | null>(null);
  const data = REVENUE_SERIES[range];
  const total = data.reduce((sum, point) => sum + point.value, 0);
  const max = Math.max(...data.map((point) => point.value));
  const min = Math.min(...data.map((point) => point.value));

  const points = useMemo(() => {
    const yMin = Math.max(0, min * 0.8);
    const yMax = max * 1.08;
    return data.map((point, index) => ({
      x: (index / (data.length - 1)) * W,
      y: H - BOTTOM - ((point.value - yMin) / (yMax - yMin)) * (H - TOP - BOTTOM),
    }));
  }, [data, max, min]);

  const linePath = useMemo(() => smoothPath(points), [points]);
  const areaPath = `${linePath} L ${W} ${H} L 0 ${H} Z`;

  const labelIndexes =
    data.length <= 7
      ? data.map((_, index) => index)
      : [0, Math.round((data.length - 1) * 0.25), Math.round((data.length - 1) * 0.5), Math.round((data.length - 1) * 0.75), data.length - 1];

  const columnWidth = W / (data.length - 1);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-[0.1em] text-muted uppercase">
            Revenue · last {range === "7D" ? "7 days" : range === "30D" ? "30 days" : "90 days"}
          </p>
          <div className="mt-1 flex flex-wrap items-end gap-2.5">
            <p className="text-[30px] leading-none font-extrabold tracking-[-0.04em] text-ink">
              {whole(total)}
            </p>
            <span className="mb-0.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10.5px] font-extrabold text-emerald-700">
              +12.8%
            </span>
          </div>
        </div>
        <div className="flex rounded-full bg-paper p-1">
          {RANGES.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                onRangeChange(option);
                setHovered(null);
              }}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-[11px] font-extrabold transition",
                range === option
                  ? "bg-white text-ink shadow-[0_6px_14px_-8px_rgba(30,20,90,0.45)]"
                  : "text-muted hover:text-ink",
              )}
              aria-pressed={range === option}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-5 h-[220px] w-full select-none" onMouseLeave={() => setHovered(null)}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
          role="img"
          aria-label={`Revenue chart for the last ${range}`}
        >
          <defs>
            <linearGradient id="revenue-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6c4bf4" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#6c4bf4" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75, 1].map((fraction) => {
            const y = TOP + (H - TOP - BOTTOM) * (1 - fraction);
            return (
              <line
                key={fraction}
                x1="0"
                x2={W}
                y1={y}
                y2={y}
                stroke="#e9e6f2"
                strokeWidth="1"
                strokeDasharray="4 6"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}

          <path d={areaPath} fill="url(#revenue-area)" />
          <path
            d={linePath}
            fill="none"
            stroke="#5b5bf6"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />

          {hovered !== null ? (
            <>
              <line
                x1={points[hovered].x}
                x2={points[hovered].x}
                y1={TOP - 4}
                y2={H - BOTTOM}
                stroke="#c7bfec"
                strokeWidth="1"
                strokeDasharray="4 4"
                vectorEffect="non-scaling-stroke"
              />
              <circle
                cx={points[hovered].x}
                cy={points[hovered].y}
                r={5}
                fill="#ffffff"
                stroke="#5b5bf6"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
              />
            </>
          ) : null}

          {points.map((point, index) => {
            const start = index === 0 ? 0 : point.x - columnWidth / 2;
            const end = index === points.length - 1 ? W : point.x + columnWidth / 2;
            return (
              <rect
                key={index}
                x={start}
                y={0}
                width={end - start}
                height={H}
                fill="transparent"
                onMouseEnter={() => setHovered(index)}
              />
            );
          })}
        </svg>

        {hovered !== null ? (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-xl bg-ink px-3 py-2 text-white shadow-[0_16px_30px_-12px_rgba(20,15,60,0.6)]"
            style={{
              left: `clamp(66px, ${(points[hovered].x / W) * 100}%, calc(100% - 66px))`,
              top: `${Math.max(12, (points[hovered].y / H) * 100 - 3)}%`,
            }}
          >
            <p className="text-[9.5px] font-bold text-white/55">{data[hovered].label}</p>
            <p className="mt-0.5 text-xs font-extrabold">{money(data[hovered].value)}</p>
          </div>
        ) : null}
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px] font-semibold text-muted">
        {labelIndexes.map((index) => (
          <span key={index}>{data[index].label}</span>
        ))}
      </div>
    </div>
  );
}
