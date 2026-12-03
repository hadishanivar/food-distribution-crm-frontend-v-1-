"use client";

import { useId } from "react";
import { compact, fa, money } from "@/lib/utils/format";
import { cn } from "./primitives";

export interface SeriesPoint {
  label: string;
  value: number;
  count?: number;
}

export function AreaTrend({
  points,
  height = 190,
  color = "#147152",
  showCounts = false,
}: {
  points: SeriesPoint[];
  height?: number;
  color?: string;
  showCounts?: boolean;
}) {
  const gradientId = useId().replace(/:/g, "");
  const width = 640;
  const plotHeight = 200;
  const top = 16;
  const bottom = 8;
  const max = Math.max(...points.map((p) => p.value), 1);
  const step = points.length > 1 ? width / (points.length - 1) : width;
  const coords = points.map((point, index) => {
    const x = index * step;
    const y = top + (1 - point.value / max) * (plotHeight - top - bottom);
    return { x, y, point };
  });
  const line = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const area = `${line} L${width},${plotHeight} L0,${plotHeight} Z`;

  return (
    <div className="w-full" dir="ltr">
      <div className="relative" style={{ height }}>
        <svg viewBox={`0 0 ${width} ${plotHeight}`} preserveAspectRatio="none" className="h-full w-full">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.3" />
              <stop offset="100%" stopColor={color} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75, 1].map((ratio) => (
            <line
              key={ratio}
              x1="0"
              x2={width}
              y1={top + ratio * (plotHeight - top - bottom)}
              y2={top + ratio * (plotHeight - top - bottom)}
              stroke="#e2e8e5"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              strokeDasharray="4 6"
            />
          ))}
          <path d={area} fill={`url(#${gradientId})`} />
          <path
            d={line}
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          {coords.map((c) => (
            <g key={c.point.label}>
              <circle cx={c.x} cy={c.y} r="4.5" fill="#fff" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke">
                <title>{`${c.point.label}: ${money(c.point.value)}`}</title>
              </circle>
            </g>
          ))}
        </svg>
        <span className="pointer-events-none absolute left-1 top-0 rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
          {compact(max)}
        </span>
      </div>
      <div className="mt-1.5 flex justify-between gap-1 overflow-hidden text-[10px] text-slate-400">
        {points.map((point, index) => {
          const step = Math.ceil(points.length / 10);
          const visible = index % step === 0 || index === points.length - 1;
          return (
            <span key={`${point.label}-${index}`} className="flex-1 text-center whitespace-nowrap">
              {visible ? point.label : "\u00A0"}
              {visible && showCounts && point.count ? (
                <span className="block text-[9px] text-slate-300">{fa(point.count)}</span>
              ) : null}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function BarList({
  rows,
  valueLabel,
}: {
  rows: Array<{ label: string; sub?: string; value: number; color?: string }>;
  valueLabel?: (value: number) => string;
}) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="space-y-3.5">
      {rows.map((row) => (
        <div key={row.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-700">{row.label}</p>
              {row.sub ? <p className="mt-0.5 text-[10px] text-slate-400">{row.sub}</p> : null}
            </div>
            <span className="shrink-0 text-[11px] font-bold text-slate-600">
              {valueLabel ? valueLabel(row.value) : compact(row.value)}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.max(3, Math.round((row.value / max) * 100))}%`,
                background: row.color ?? "#147152",
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Donut({
  data,
  size = 168,
  centerLabel,
  centerValue,
}: {
  data: Array<{ label: string; value: number; color: string }>;
  size?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="#f1f5f2" strokeWidth="20" />
          {total > 0 &&
            data.map((item) => {
              const length = (item.value / total) * circumference;
              const circle = (
                <circle
                  key={item.label}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth="20"
                  strokeDasharray={`${Math.max(0, length - 2)} ${circumference}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="round"
                >
                  <title>{`${item.label}: ${compact(item.value)} تومان`}</title>
                </circle>
              );
              offset += length;
              return circle;
            })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-[10px] text-slate-400">{centerLabel}</p>
            <p className="mt-0.5 text-sm font-extrabold text-ink">{centerValue}</p>
          </div>
        </div>
      </div>
      <div className="w-full space-y-2">
        {data.slice(0, 6).map((item) => (
          <div key={item.label} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="flex min-w-0 items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: item.color }} />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="shrink-0 font-semibold text-slate-500">
              {total > 0 ? `${fa(Math.round((item.value / total) * 100))}٪` : "۰٪"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Sparkline({ values, color = "#147152", className }: { values: number[]; color?: string; className?: string }) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const path = values
    .map((value, index) => {
      const x = (index / Math.max(1, values.length - 1)) * 100;
      const y = 28 - ((value - min) / range) * 24;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className={cn("h-8 w-full", className)}>
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
