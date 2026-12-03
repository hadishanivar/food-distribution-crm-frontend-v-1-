import type { Role } from "@/lib/domain/types";
import type { IconName } from "@/components/ui/icons";

export interface NavItem {
  href: string;
  label: string;
  driverLabel?: string;
  icon: IconName;
  roles: Role[];
}

export interface PageMeta {
  title: string;
  subtitle: string;
}

export interface NavItem {
  href: string;
  label: string;
  driverLabel?: string;
  icon: IconName;
  roles: Role[];
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "داشبورد", icon: "dashboard", roles: ["manager", "sales"] },
  { href: "/customers", label: "مشتریان", icon: "users", roles: ["manager", "sales"] },
  { href: "/map", label: "نقشه و موقعیت", icon: "map", roles: ["manager", "sales"] },
  { href: "/orders", label: "سفارش و فاکتور", icon: "cart", roles: ["manager", "sales", "warehouse"] },
  {
    href: "/delivery",
    label: "ارسال و مسیر",
    driverLabel: "مسیر امروز من",
    icon: "truck",
    roles: ["manager", "sales", "warehouse", "driver"],
  },
  { href: "/warehouse", label: "مدیریت انبار", icon: "box", roles: ["manager", "warehouse"] },
  { href: "/finance", label: "مالی و وصول", icon: "wallet", roles: ["manager", "sales"] },
  { href: "/reports", label: "گزارش‌ها", icon: "chart", roles: ["manager", "sales"] },
];

export const PAGE_META: Record<string, PageMeta> = {
  "/dashboard": { title: "داشبورد", subtitle: "نمای کلی فروش، تیم فروش و مطالبات" },
  "/customers": { title: "مشتریان", subtitle: "پرونده مشتری، آدرس، موقعیت GPS و سقف اعتبار" },
  "/map": { title: "نقشه مشتریان", subtitle: "پراکندگی مشتریان و ثبت موقعیت با GPS دستگاه" },
  "/orders": { title: "سفارش‌ها و فاکتورها", subtitle: "ثبت سفارش، رزرو موجودی و صدور فاکتور" },
  "/delivery": { title: "ارسال و مسیر", subtitle: "تخصیص راننده، بار هر مقصد و تأیید تحویل" },
  "/warehouse": { title: "مدیریت انبار", subtitle: "موجودی، رزرو، هشدار کمبود و تاریخ انقضا" },
  "/finance": { title: "مالی و وصول", subtitle: "دریافت وجه، مانده حساب و اعتبار مشتریان" },
  "/reports": { title: "گزارش‌ها", subtitle: "تحلیل فروش، کالا و عملکرد فروشندگان" },
};


export const findNavItem = (pathname: string) =>
  NAV_ITEMS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`)) ?? null;

export const navForRole = (role: Role | undefined) =>
  role ? NAV_ITEMS.filter((item) => item.roles.includes(role)) : [];

export const isPathAllowed = (pathname: string, role: Role | undefined) => {
  const nav = navForRole(role);
  if (!nav.length) return false;
  return nav.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
};
