"use client";

import { useEffect, type ReactNode } from "react";
import { Icon, type IconName } from "./icons";
import { fa, initials } from "@/lib/utils/format";
import { useCrm } from "@/lib/store/crm-provider";

export const cn = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(" ");

export type Tone = "brand" | "sky" | "amber" | "rose" | "slate" | "violet";

const toneStyles: Record<Tone, { bg: string; text: string; ring: string; solid: string }> = {
  brand: { bg: "bg-brand-50", text: "text-brand-700", ring: "bg-brand-500", solid: "#147152" },
  sky: { bg: "bg-sky-50", text: "text-sky-700", ring: "bg-sky-500", solid: "#0284c7" },
  amber: { bg: "bg-amber-50", text: "text-amber-700", ring: "bg-amber-500", solid: "#d97706" },
  rose: { bg: "bg-rose-50", text: "text-rose-600", ring: "bg-rose-500", solid: "#e11d48" },
  slate: { bg: "bg-slate-100", text: "text-slate-600", ring: "bg-slate-400", solid: "#64748b" },
  violet: { bg: "bg-violet-50", text: "text-violet-700", ring: "bg-violet-500", solid: "#7c3aed" },
};

export function Stat({
  label,
  value,
  hint,
  icon,
  tone = "brand",
  trend,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: IconName;
  tone?: Tone;
  trend?: { value: string; up?: boolean };
}) {
  const t = toneStyles[tone];
  return (
    <div className="card-pad rise">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-2.5 text-[1.35rem] font-extrabold leading-tight text-ink sm:text-2xl">{value}</p>
        </div>
        <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-2xl", t.bg, t.text)}>
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px]">
        {trend ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
              trend.up === false ? "bg-rose-50 text-rose-600" : "bg-brand-50 text-brand-700",
            )}
          >
            <Icon name={trend.up === false ? "chevronDown" : "arrowLeft"} className="h-3 w-3 rotate-45" />
            {trend.value}
          </span>
        ) : null}
        {hint ? <span className="text-slate-400">{hint}</span> : null}
      </div>
    </div>
  );
}

const badgeTones = {
  brand: "bg-brand-50 text-brand-700",
  sky: "bg-sky-50 text-sky-700",
  amber: "bg-amber-50 text-amber-700",
  rose: "bg-rose-50 text-rose-600",
  slate: "bg-slate-100 text-slate-600",
  violet: "bg-violet-50 text-violet-700",
} as const;

export type BadgeTone = keyof typeof badgeTones;

export function Badge({
  children,
  tone = "slate",
  dot,
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  dot?: string;
  className?: string;
}) {
  return (
    <span className={cn("badge", badgeTones[tone], className)}>
      {dot ? <span className={cn("h-1.5 w-1.5 rounded-full", dot)} /> : null}
      {children}
    </span>
  );
}

export function Progress({
  value,
  tone = "brand",
  size = "md",
}: {
  value: number;
  tone?: Tone;
  size?: "sm" | "md" | "lg";
}) {
  const height = size === "sm" ? "h-1.5" : size === "lg" ? "h-3" : "h-2";
  const color =
    tone === "rose"
      ? "bg-rose-500"
      : tone === "amber"
        ? "bg-amber-500"
        : tone === "sky"
          ? "bg-sky-500"
          : tone === "violet"
            ? "bg-violet-500"
            : "bg-brand-500";
  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-slate-100", height)}>
      <div
        className={cn("h-full rounded-full transition-all duration-500", color)}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

const avatarPalette = [
  "from-brand-500 to-brand-700",
  "from-sky-500 to-sky-700",
  "from-amber-500 to-amber-700",
  "from-violet-500 to-violet-700",
  "from-rose-500 to-rose-700",
  "from-teal-500 to-teal-700",
];

export function Avatar({
  name,
  size = "md",
  color,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  color?: string;
}) {
  const dims = size === "sm" ? "h-8 w-8 text-[11px]" : size === "lg" ? "h-14 w-14 text-lg" : "h-10 w-10 text-xs";
  const hash = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const gradient = avatarPalette[hash % avatarPalette.length];
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-2xl bg-gradient-to-br font-bold text-white shadow-sm",
        dims,
        !color && gradient,
      )}
      style={color ? { background: color } : undefined}
    >
      {initials(name) || "؟"}
    </span>
  );
}

export function SectionHead({
  title,
  subtitle,
  action,
  icon,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: IconName;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        {icon ? (
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <Icon name={icon} className="h-4.5 w-4.5" />
          </span>
        ) : null}
        <div>
          <h3 className="text-sm font-bold text-ink sm:text-base">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p> : null}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = "max-w-2xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="بستن"
        className="absolute inset-0 h-full w-full cursor-default"
        onClick={onClose}
      />
      <div
        className={cn(
          "relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-float scroll-thin sm:rounded-3xl",
          width,
        )}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:px-6">
          <div>
            <h2 className="text-base font-bold text-ink">{title}</h2>
            {subtitle ? <p className="mt-1 text-xs text-slate-400">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="بستن"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 py-5 sm:px-6">{children}</div>
        {footer ? (
          <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-white/95 px-5 py-3.5 backdrop-blur sm:px-6">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="label">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[10px] text-slate-400">{hint}</span> : null}
    </label>
  );
}

export function EmptyState({
  icon = "box",
  title,
  description,
  action,
}: {
  icon?: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-slate-400 shadow-sm">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <div>
        <p className="text-sm font-bold text-slate-700">{title}</p>
        {description ? <p className="mt-1 text-xs text-slate-400">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: Array<{ key: T; label: string; count?: number }>;
  value: T;
  onChange: (key: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-slate-100/80 p-1.5">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onChange(item.key)}
          className={cn(
            "flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition",
            value === item.key ? "bg-white text-brand-700 shadow-sm" : "text-slate-500 hover:text-slate-700",
          )}
        >
          {item.label}
          {typeof item.count === "number" ? (
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                value === item.key ? "bg-brand-50 text-brand-700" : "bg-white/70 text-slate-400",
              )}
            >
              {fa(item.count)}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function Toasts() {
  const { toasts } = useCrm();
  return (
    <div className="fixed bottom-5 left-1/2 z-[2000] flex w-[92vw] max-w-sm -translate-x-1/2 flex-col gap-2 sm:left-6 sm:translate-x-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "toast-in flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium text-white shadow-float",
            toast.kind === "error" ? "bg-rose-600" : toast.kind === "info" ? "bg-slate-800" : "bg-brand-700",
          )}
        >
          <Icon name={toast.kind === "error" ? "alert" : "check"} className="h-4.5 w-4.5 shrink-0" />
          <span className="leading-6">{toast.message}</span>
        </div>
      ))}
    </div>
  );
}

export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-dashed border-slate-100 py-2.5 last:border-0">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="text-xs font-semibold text-slate-700">{value}</span>
    </div>
  );
}
