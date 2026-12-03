import type { OrderStatus, PaymentMethod, Role } from "../domain/types";

const numberFa = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 });
const numberFa1 = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });

export const fa = (n: number) => numberFa.format(Math.round(Number.isFinite(n) ? n : 0));

const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

/** Accepts Persian/Arabic/Latin digits and separators, returns a number. */
export const parseNumber = (input: string) => {
  const normalized = input
    .replace(/[۰-۹]/g, (d) => String(persianDigits.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)))
    .replace(/[^\d]/g, "");
  return normalized ? Number(normalized) : 0;
};

export const money = (n: number) => `${fa(n)} تومان`;

export const compact = (n: number) => {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${numberFa1.format(n / 1_000_000_000)} میلیارد`;
  if (abs >= 1_000_000) return `${numberFa1.format(n / 1_000_000)} میلیون`;
  if (abs >= 1_000) return `${numberFa1.format(n / 1_000)} هزار`;
  return fa(n);
};

export const compactMoney = (n: number) => `${compact(n)} تومان`;

// Persian calendar with Persian digits, matching the number formatting used
// across the whole product (`fa`/`money` helpers below).
const locale = "fa-IR";
const dateFmt = new Intl.DateTimeFormat(locale, {
  day: "numeric",
  month: "long",
  year: "numeric",
});
const shortDateFmt = new Intl.DateTimeFormat(locale, {
  day: "2-digit",
  month: "2-digit",
});
const timeFmt = new Intl.DateTimeFormat(locale, {
  hour: "2-digit",
  minute: "2-digit",
});
const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: "long" });

export const jDate = (iso: string) => (iso ? dateFmt.format(new Date(iso)) : "—");
export const jShort = (iso: string) => (iso ? shortDateFmt.format(new Date(iso)) : "—");
export const jTime = (iso: string) => (iso ? timeFmt.format(new Date(iso)) : "—");
export const jWeekday = (iso: string) => (iso ? weekdayFmt.format(new Date(iso)) : "—");
export const jDateTime = (iso: string) => (iso ? `${jDate(iso)} • ${jTime(iso)}` : "—");

export const todayLabel = () => {
  const now = new Date();
  return `${weekdayFmt.format(now)} ${dateFmt.format(now)}`;
};

export const daysBetween = (a: string, b: Date = new Date()) =>
  Math.round((new Date(a).getTime() - b.getTime()) / 86_400_000);

export const expiryTone = (expiry: string | null) => {
  if (!expiry) return { label: "بدون تاریخ", tone: "neutral" as const, days: null };
  const days = daysBetween(expiry);
  const label = jDate(expiry);
  if (days < 0) return { label, tone: "danger" as const, days };
  if (days <= 14) return { label, tone: "danger" as const, days };
  if (days <= 35) return { label, tone: "warning" as const, days };
  return { label, tone: "ok" as const, days };
};

export const statusMeta: Record<
  OrderStatus,
  { label: string; badge: string; dot: string; short: string }
> = {
  draft: {
    label: "پیش‌نویس",
    short: "پیش‌نویس",
    badge: "bg-slate-100 text-slate-600",
    dot: "bg-slate-400",
  },
  confirmed: {
    label: "تایید و رزرو موجودی",
    short: "تایید شده",
    badge: "bg-sky-50 text-sky-700",
    dot: "bg-sky-500",
  },
  loaded: {
    label: "بارگیری شده",
    short: "بارگیری",
    badge: "bg-indigo-50 text-indigo-700",
    dot: "bg-indigo-500",
  },
  delivering: {
    label: "در مسیر مشتری",
    short: "در مسیر",
    badge: "bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  delivered: {
    label: "تحویل شده",
    short: "تحویل شده",
    badge: "bg-brand-50 text-brand-700",
    dot: "bg-brand-500",
  },
  canceled: {
    label: "لغو شده",
    short: "لغو",
    badge: "bg-rose-50 text-rose-600",
    dot: "bg-rose-400",
  },
};

export const activeOrderStatuses: OrderStatus[] = ["confirmed", "loaded", "delivering"];

export const roleMeta: Record<Role, { label: string; icon: string; home: string; desc: string }> = {
  manager: {
    label: "مدیر مجموعه",
    icon: "shield",
    home: "/dashboard",
    desc: "دسترسی کامل به فروش، انبار، مالی و عملکرد تیم",
  },
  sales: {
    label: "فروشنده",
    icon: "user",
    home: "/dashboard",
    desc: "پرونده مشتریان خودم، سفارش‌ها و وصول مطالبات",
  },
  warehouse: {
    label: "مسئول انبار",
    icon: "box",
    home: "/warehouse",
    desc: "موجودی، رزرو سفارش‌ها، تاریخ انقضا و بارگیری",
  },
  driver: {
    label: "راننده",
    icon: "truck",
    home: "/delivery",
    desc: "مسیر امروز، بار هر مقصد و تأیید تحویل",
  },
};

export const methodOptions: PaymentMethod[] = ["نقدی", "کارت به کارت", "چک", "واریز بانکی"];

export const customerTypes = [
  "سوپرمارکت",
  "هایپر",
  "رستوران",
  "کافه",
  "بقالی",
  "فروشگاه زنجیره‌ای",
] as const;

export const initials = (name: string) =>
  name
    .replace(/^(سوپرمارکت|هایپر|فروشگاه زنجیره‌ای|رستوران|کافه|بقالی)\s/, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");

export const mapsLink = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

export const pct = (value: number, total: number) =>
  total <= 0 ? 0 : Math.min(100, Math.round((value / total) * 100));
