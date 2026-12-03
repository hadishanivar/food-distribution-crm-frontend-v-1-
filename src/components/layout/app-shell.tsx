"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useCrm } from "@/lib/store/crm-provider";
import { expiryTone, fa, roleMeta, todayLabel } from "@/lib/utils/format";
import { dashboardKpis, expiringProducts, lowStockProducts } from "@/lib/domain/selectors";
import { NAV_ITEMS, PAGE_META, isPathAllowed, navForRole } from "@/lib/config/navigation";
import { Icon, type IconName } from "@/components/ui/icons";
import { Avatar, Toasts, cn } from "@/components/ui/primitives";

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-3">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-300 to-brand-500 text-brand-950 shadow-lg shadow-brand-950/40">
        <Icon name="box" className="h-6 w-6" strokeWidth={2} />
      </span>
      <span className="leading-tight">
        <span className="block text-base font-extrabold text-white">پخش پارمیس</span>
        <span className="block text-[10px] font-medium text-brand-200/80">CRM توزیع مواد غذایی</span>
      </span>
    </Link>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { state, currentUser, logout, resetDemo, notify } = useCrm();
  const pathname = usePathname();
  const router = useRouter();
  const role = currentUser?.role;
  const items = navForRole(role);
  const kpis = useMemo(() => dashboardKpis(state), [state]);

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-brand-950 via-brand-900 to-brand-950">
      <div className="px-5 pb-4 pt-6">
        <Brand />
      </div>
      <div className="mx-4 mb-4 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
        <div className="flex items-center justify-between text-[10px] text-brand-200/80">
          <span>فروش ماه جاری</span>
          <span className="rounded-full bg-brand-400/15 px-1.5 py-0.5 font-bold text-brand-200">
            {fa(kpis.monthCount)} فاکتور
          </span>
        </div>
        <p className="mt-1.5 text-sm font-extrabold text-white">
          {new Intl.NumberFormat("fa-IR").format(Math.round(kpis.monthSales / 1_000_000))}
          <span className="mr-1 text-[10px] font-medium text-brand-200/70">میلیون تومان</span>
        </p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-l from-brand-300 to-brand-400"
            style={{ width: `${Math.min(100, Math.round((kpis.monthSales / 3_000_000_000) * 100))}%` }}
          />
        </div>
      </div>

      <nav className="scroll-thin flex-1 space-y-1 overflow-y-auto px-3">
        <p className="px-2 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-wider text-brand-300/60">
          پنل کاری
        </p>
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const label = item.driverLabel && role === "driver" ? item.driverLabel : item.label;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition",
                active
                  ? "bg-white text-brand-900 shadow-lg shadow-brand-950/30"
                  : "text-brand-100/75 hover:bg-white/10 hover:text-white",
              )}
            >
              <Icon
                name={item.icon}
                className={cn("h-4.5 w-4.5", active ? "text-brand-600" : "text-brand-300/80")}
              />
              <span className="flex-1">{label}</span>
              {item.href === "/orders" && kpis.openCount > 0 ? (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                    active ? "bg-brand-50 text-brand-700" : "bg-brand-400/20 text-brand-100",
                  )}
                >
                  {fa(kpis.openCount)}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-2 p-3">
        <button
          type="button"
          onClick={() => {
            resetDemo();
            notify("داده‌های نمونه بازنشانی شد.", "info");
          }}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-medium text-brand-200/70 transition hover:bg-white/10 hover:text-white"
        >
          <Icon name="refresh" className="h-3.5 w-3.5" />
          بازنشانی داده‌های نمونه
        </button>
        <div className="flex items-center gap-2.5 rounded-2xl bg-white/8 p-2.5 ring-1 ring-white/10">
          <Avatar name={currentUser?.name ?? "کاربر"} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-white">{currentUser?.name}</p>
            <p className="truncate text-[10px] text-brand-200/70">
              {role ? roleMeta[role].label : ""}
            </p>
          </div>
          <button
            type="button"
            aria-label="خروج"
            onClick={() => {
              logout();
              router.replace("/login");
            }}
            className="grid h-8 w-8 place-items-center rounded-lg text-brand-200/70 transition hover:bg-white/10 hover:text-white"
          >
            <Icon name="logout" className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface NotificationRow {
  icon: IconName;
  title: string;
  caption: string;
  href: string;
  tone: string;
}

export function AppShell({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  const { state, ready, currentUser } = useCrm();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  const role = currentUser?.role;
  const allowed = useMemo(() => navForRole(role).map((item) => item.href), [role]);

  useEffect(() => {
    if (!ready) return;
    if (!currentUser) {
      router.replace("/login");
      return;
    }
    if (!isPathAllowed(pathname, role)) {
      router.replace(roleMeta[currentUser.role].home);
    }
  }, [ready, currentUser, allowed, pathname, router]);

  useEffect(() => {
    setMenuOpen(false);
    setBellOpen(false);
  }, [pathname]);

  const meta = PAGE_META[pathname] ?? { title: "پنل پارمیس", subtitle: "" };
  const title = pathname === "/delivery" && role === "driver" ? "مسیر امروز من" : meta.title;
  const subtitle =
    pathname === "/delivery" && role === "driver"
      ? "فاکتورهای تخصیص‌یافته، بار هر مقصد و تأیید تحویل"
      : meta.subtitle;

  const notifications = useMemo<NotificationRow[]>(() => {
    const rows: NotificationRow[] = [];
    for (const product of lowStockProducts(state).slice(0, 3)) {
      rows.push({
        icon: "alert",
        title: `کمبود موجودی: ${product.name}`,
        caption: `${fa(product.stock)} ${product.unit} باقی مانده • حداقل ${fa(product.minStock)}`,
        href: "/warehouse",
        tone: "bg-rose-50 text-rose-600",
      });
    }
    for (const row of expiringProducts(state, 14).slice(0, 2)) {
      rows.push({
        icon: "clock",
        title: `نزدیک تاریخ مصرف: ${row.product.name}`,
        caption: `تا ${fa(Math.max(0, row.days))} روز • ${expiryTone(row.product.expiry).label}`,
        href: "/warehouse",
        tone: "bg-amber-50 text-amber-600",
      });
    }
    const unassigned = state.orders.filter((o) => o.status === "confirmed" && !o.driverId).length;
    if (unassigned) {
      rows.push({
        icon: "truck",
        title: `${fa(unassigned)} فاکتور بدون راننده`,
        caption: "برای ارسال فردا راننده تخصیص دهید",
        href: "/delivery",
        tone: "bg-sky-50 text-sky-600",
      });
    }
    return rows.slice(0, 6);
  }, [state]);

  if (!ready || !currentUser) {
    return (
      <div className="grid min-h-screen place-items-center bg-brand-950">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="grid h-16 w-16 animate-pulse place-items-center rounded-3xl bg-gradient-to-br from-brand-300 to-brand-500 text-brand-950">
            <Icon name="box" className="h-8 w-8" strokeWidth={2} />
          </span>
          <div>
            <p className="text-lg font-extrabold text-white">پخش پارمیس</p>
            <p className="mt-1 text-xs text-brand-200/70">در حال بارگذاری داده‌های CRM…</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sand">
      <aside className="fixed inset-y-0 right-0 z-40 hidden w-[272px] lg:block">
        <SidebarContent />
      </aside>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="بستن منو"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 right-0 w-[280px] max-w-[86vw] shadow-float">
            <SidebarContent onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="lg:mr-[272px]">
        <header className="sticky top-0 z-30 border-b border-black/5 bg-sand/85 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="منو"
                onClick={() => setMenuOpen(true)}
                className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 lg:hidden"
              >
                <Icon name="menu" className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-base font-extrabold text-ink sm:text-lg">{title}</h1>
                <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">{subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {actions}
              <span className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-medium text-slate-500 md:flex">
                <Icon name="calendar" className="h-3.5 w-3.5 text-brand-600" />
                {todayLabel()}
              </span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setBellOpen((prev) => !prev)}
                  className="relative grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:text-brand-700"
                  aria-label="اعلان‌ها"
                >
                  <Icon name="bell" className="h-4.5 w-4.5" />
                  {notifications.length ? (
                    <span className="absolute -left-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                      {fa(notifications.length)}
                    </span>
                  ) : null}
                </button>
                {bellOpen ? (
                  <>
                    <button
                      type="button"
                      aria-label="بستن اعلان‌ها"
                      className="fixed inset-0 z-10 cursor-default"
                      onClick={() => setBellOpen(false)}
                    />
                    <div className="absolute left-0 top-12 z-20 w-[290px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-float sm:w-[330px]">
                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                        <p className="text-xs font-bold text-ink">اعلان‌های عملیاتی</p>
                        <span className="badge bg-brand-50 text-brand-700">{fa(notifications.length)} مورد</span>
                      </div>
                      <div className="max-h-[330px] overflow-y-auto scroll-thin">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-8 text-center text-xs text-slate-400">اعلان جدیدی ندارید.</p>
                        ) : (
                          notifications.map((row, index) => (
                            <Link
                              key={`${row.title}-${index}`}
                              href={row.href}
                              className="flex items-start gap-2.5 border-b border-slate-50 px-4 py-3 transition last:border-0 hover:bg-slate-50"
                            >
                              <span className={cn("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl", row.tone)}>
                                <Icon name={row.icon} className="h-4 w-4" />
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-[11px] font-bold text-slate-700">{row.title}</span>
                                <span className="mt-0.5 block text-[10px] text-slate-400">{row.caption}</span>
                              </span>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
              <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 sm:flex">
                <div className="text-left">
                  <p className="text-[11px] font-bold text-ink">{currentUser.name}</p>
                  <p className="text-[9px] text-slate-400">{roleMeta[currentUser.role].label}</p>
                </div>
                <Avatar name={currentUser.name} size="sm" />
              </div>
            </div>
          </div>
        </header>

        <main className="px-4 pb-16 pt-5 sm:px-6 lg:px-10">{children}</main>
      </div>

      <Toasts />
    </div>
  );
}
