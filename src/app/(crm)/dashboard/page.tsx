"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { AreaTrend, BarList } from "@/components/ui/charts";
import { Avatar, Badge, InfoRow, Progress, SectionHead, Stat, Tabs, cn } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { CustomerForm } from "@/components/forms/customer-form";
import { OrderForm } from "@/components/forms/order-form";
import { useCrm } from "@/lib/store/crm-provider";
import {
  ACTIVE_STATUSES,
  customerDebt,
  dashboardKpis,
  expiringProducts,
  lowStockProducts,
  orderTotal,
  salesPerformance,
  salesRanking,
  salesSeries,
  topProducts,
  visibleCustomers,
  visibleOrders,
} from "@/lib/domain/selectors";
import { compact, compactMoney, fa, jDate, jTime, money, statusMeta } from "@/lib/utils/format";

const activityIcon = {
  order: "cart",
  delivery: "truck",
  payment: "wallet",
  customer: "users",
  stock: "box",
} as const;

export default function DashboardPage() {
  const { state, currentUser } = useCrm();
  const [range, setRange] = useState<7 | 14 | 30>(7);
  const [customerFormOpen, setCustomerFormOpen] = useState(false);
  const [orderFormOpen, setOrderFormOpen] = useState(false);

  const isManager = currentUser?.role === "manager";
  const me = state.salespeople.find((person) => person.id === currentUser?.userId);
  const perf = me ? salesPerformance(state, me) : null;
  const kpis = useMemo(() => dashboardKpis(state), [state]);
  const myCustomers = useMemo(() => visibleCustomers(state), [state]);
  const myOrders = useMemo(() => visibleOrders(state), [state]).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const series = useMemo(() => salesSeries(state, range), [state, range]);
  const ranking = useMemo(() => salesRanking(state), [state]);
  const products = useMemo(() => topProducts(state, 5), [state]);
  const lowStock = useMemo(() => lowStockProducts(state), [state]);
  const expiring = useMemo(() => expiringProducts(state, 14), [state]);
  const alerts = useMemo(
    () =>
      myCustomers
        .map((customer) => ({
          customer,
          debt: customerDebt(state, customer.id),
          usage: customer.creditLimit ? Math.round((Math.max(0, customerDebt(state, customer.id)) / customer.creditLimit) * 100) : 0,
        }))
        .filter((row) => row.usage >= 65)
        .sort((a, b) => b.usage - a.usage)
        .slice(0, 3),
    [state, myCustomers],
  );

  const myDebt = isManager
    ? kpis.debt
    : myCustomers.reduce((sum, customer) => sum + Math.max(0, customerDebt(state, customer.id)), 0);
  const openCount = myOrders.filter((order) => ACTIVE_STATUSES.includes(order.status) || order.status === "draft").length;
  const mySalesValue = isManager ? kpis.monthSales : perf?.value ?? 0;

  return (
    <AppShell
      actions={
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setCustomerFormOpen(true)} className="btn-outline px-3 py-2 text-xs">
            <Icon name="plus" className="h-4 w-4" />
            <span className="hidden sm:inline">مشتری جدید</span>
          </button>
          <button type="button" onClick={() => setOrderFormOpen(true)} className="btn-primary px-3 py-2 text-xs">
            <Icon name="cart" className="h-4 w-4" />
            <span className="hidden sm:inline">سفارش جدید</span>
          </button>
        </div>
      }
    >
      <div className="mb-5 overflow-hidden rounded-3xl bg-gradient-to-l from-brand-800 via-brand-700 to-brand-600 p-5 text-white shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] text-brand-100/80">
              {isManager ? "پنل مدیریت پخش پارمیس" : `پنل فروشنده • ${me?.region ?? ""}`}
            </p>
            <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
              {currentUser?.name} خوش آمدید
            </h2>
            <p className="mt-1.5 max-w-lg text-[11px] leading-5 text-brand-100/70">
              {isManager
                ? "وضعیت فروش، تیم، انبار و مطالبات را در یک نگاه بررسی کنید. اعلان‌های عملیاتی در بالای صفحه قابل مشاهده است."
                : "فروش هدف ماه شما و وضعیت مشتریان تحت پوشش؛ برای ثبت سفارش یا مشتری جدید از دکمه‌های بالا استفاده کنید."}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
              <p className="text-[10px] text-brand-100/70">{isManager ? "فروش ماه" : "فروش تحقق‌یافته"}</p>
              <p className="mt-1 text-lg font-extrabold">{compact(mySalesValue)}</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
              <p className="text-[10px] text-brand-100/70">سفارش‌های باز</p>
              <p className="mt-1 text-lg font-extrabold">{fa(openCount)}</p>
            </div>
          </div>
        </div>
        {!isManager && me && perf ? (
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-[10px] text-brand-100/80">
              <span>تحقق هدف ماهانه ({compactMoney(me.target)})</span>
              <span className="font-bold">{fa(perf.progress)}٪</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-gradient-to-l from-brand-200 to-white" style={{ width: `${perf.progress}%` }} />
            </div>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat
          label={isManager ? "فروش امروز" : "فاکتورهای من"}
          value={isManager ? compactMoney(kpis.todaySales) : `${fa(perf?.count ?? 0)} فاکتور`}
          icon="cart"
          tone="brand"
          trend={{ value: `${fa(isManager ? kpis.todayCount : perf?.count ?? 0)} فاکتور`, up: true }}
        />
        <Stat
          label={isManager ? "کل مطالبات" : "مطالبات مشتریان من"}
          value={compactMoney(myDebt)}
          icon="wallet"
          tone="amber"
          hint="مانده حساب باز"
        />
        <Stat
          label={isManager ? "مشتریان فعال" : "مشتریان تحت پوشش"}
          value={`${fa(isManager ? kpis.activeCustomers : myCustomers.length)} مشتری`}
          icon="users"
          tone="sky"
          hint={isManager ? `از ${fa(kpis.customers)} مشتری ثبت‌شده` : "خرید در ۳۰ روز اخیر"}
        />
        <Stat
          label="میانگین سبد خرید"
          value={compactMoney(isManager ? kpis.avgBasket : perf && perf.count ? Math.round(perf.value / perf.count) : 0)}
          icon="chart"
          tone="violet"
          hint={`${fa(isManager ? kpis.units : 0)} واحد در ماه`}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="card-pad xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-ink">روند فروش {isManager ? "شرکت" : "من"}</h3>
              <p className="mt-1 text-[11px] text-slate-400">
                مجموع مبلغ فاکتورهای صادرشده در بازه انتخابی
              </p>
            </div>
            <Tabs
              items={[
                { key: "7", label: "۷ روز" },
                { key: "14", label: "۱۴ روز" },
                { key: "30", label: "۳۰ روز" },
              ]}
              value={String(range)}
              onChange={(key) => setRange(Number(key) as 7 | 14 | 30)}
            />
          </div>
          <AreaTrend
            points={
              isManager
                ? series.map((point) => ({ label: point.label, value: point.value, count: point.count }))
                : series.map((point) => {
                    const value = state.orders
                      .filter(
                        (order) =>
                          new Date(order.createdAt).toDateString() === new Date(point.date).toDateString() &&
                          order.salesId === currentUser?.userId &&
                          order.status !== "canceled" &&
                          order.status !== "draft",
                      )
                      .reduce((sum, order) => sum + orderTotal(order), 0);
                    return { label: point.label, value, count: 0 };
                  })
            }
            height={210}
          />
          <div className="mt-4 grid grid-cols-3 divide-x divide-x-reverse divide-slate-100 rounded-2xl bg-slate-50/70 py-3">
            <div className="px-3 text-center">
              <p className="text-[10px] text-slate-400">مجموع بازه</p>
              <p className="mt-1 text-sm font-extrabold text-ink">
                {compactMoney(
                  (isManager
                    ? series
                    : series
                  ).reduce((sum, point) => sum + point.value, 0),
                )}
              </p>
            </div>
            <div className="px-3 text-center">
              <p className="text-[10px] text-slate-400">تعداد فاکتور</p>
              <p className="mt-1 text-sm font-extrabold text-ink">
                {fa(series.reduce((sum, point) => sum + point.count, 0))}
              </p>
            </div>
            <div className="px-3 text-center">
              <p className="text-[10px] text-slate-400">میانگین روزانه</p>
              <p className="mt-1 text-sm font-extrabold text-ink">
                {compactMoney(series.reduce((sum, point) => sum + point.value, 0) / Math.max(1, range))}
              </p>
            </div>
          </div>
        </div>

        <div className="card-pad">
          <SectionHead
            title={isManager ? "هشدارهای عملیاتی" : "هشدار اعتبار مشتریان"}
            subtitle={isManager ? "انبار، تاریخ مصرف و اعتبار" : "مشتریان نزدیک سقف اعتبار"}
            icon="alert"
            action={
              isManager ? (
                <Link href="/warehouse" className="text-[11px] font-semibold text-brand-700">
                  انبار
                </Link>
              ) : null
            }
          />
          <div className="space-y-2.5">
            {isManager
              ? [
                  ...lowStock.slice(0, 3).map((product) => ({
                    key: product.id,
                    icon: "alert" as const,
                    tone: "bg-rose-50 text-rose-600",
                    title: product.name,
                    caption: `موجودی ${fa(product.stock)} ${product.unit} • حداقل ${fa(product.minStock)}`,
                    href: "/warehouse",
                  })),
                  ...expiring.slice(0, 2).map((row) => ({
                    key: `exp-${row.product.id}`,
                    icon: "clock" as const,
                    tone: "bg-amber-50 text-amber-600",
                    title: row.product.name,
                    caption: `تا ${fa(Math.max(0, row.days))} روز • ${jDate(row.product.expiry ?? "")}`,
                    href: "/warehouse",
                  })),
                ].map((row) => (
                  <Link
                    key={row.key}
                    href={row.href}
                    className="flex items-start gap-2.5 rounded-2xl border border-slate-100 p-2.5 transition hover:border-brand-200 hover:bg-brand-25"
                  >
                    <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-xl", row.tone)}>
                      <Icon name={row.icon} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-bold text-slate-700">{row.title}</span>
                      <span className="mt-0.5 block text-[10px] text-slate-400">{row.caption}</span>
                    </span>
                  </Link>
                ))
              : alerts.map((row) => (
                  <Link
                    key={row.customer.id}
                    href={`/customers/${row.customer.id}`}
                    className="flex items-center gap-2.5 rounded-2xl border border-slate-100 p-2.5 transition hover:border-brand-200"
                  >
                    <Avatar name={row.customer.name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-bold text-slate-700">{row.customer.name}</span>
                      <span className="mt-0.5 block text-[10px] text-slate-400">
                        مصرف اعتبار {fa(row.usage)}٪ • {compactMoney(Math.max(0, row.debt))}
                      </span>
                    </span>
                    <Progress value={row.usage} tone={row.usage > 90 ? "rose" : "amber"} size="sm" />
                  </Link>
                ))}
            {isManager && lowStock.length === 0 && expiring.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">هشدار فعالی وجود ندارد.</p>
            ) : null}
            {!isManager && alerts.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">اعتبار همه مشتریان در محدوده مجاز است.</p>
            ) : null}
          </div>
          <div className="mt-3 rounded-2xl bg-brand-25 p-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-brand-800">
              <span>فروش هدف ماه</span>
              <span>{fa(kpis.monthCount)} فاکتور</span>
            </div>
            <p className="mt-1 text-xs font-extrabold text-brand-900">{compactMoney(kpis.monthSales)}</p>
            <Progress value={Math.min(100, (kpis.monthSales / 3_000_000_000) * 100)} size="sm" />
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="card xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5">
            <SectionHead title="آخرین سفارش‌ها" subtitle="جدیدترین فاکتورهای ثبت‌شده" icon="invoice" />
            <Link href="/orders" className="mb-4 text-[11px] font-semibold text-brand-700">
              همه سفارش‌ها ←
            </Link>
          </div>
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[560px]">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="th">فاکتور</th>
                  <th className="th">مشتری</th>
                  <th className="th">مبلغ</th>
                  <th className="th">وضعیت</th>
                  <th className="th">تاریخ</th>
                </tr>
              </thead>
              <tbody>
                {myOrders.slice(0, 6).map((order) => {
                  const customer = state.customers.find((c) => c.id === order.customerId);
                  const meta = statusMeta[order.status];
                  return (
                    <tr key={order.id} className="row-hover border-t border-slate-50">
                      <td className="td font-mono text-[11px] text-slate-500">
                        <Link href={`/invoice/${order.id}`} className="hover:text-brand-700">
                          {order.code}
                        </Link>
                      </td>
                      <td className="td">
                        <div className="flex items-center gap-2">
                          <Avatar name={customer?.name ?? "?"} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-700">{customer?.name}</p>
                            <p className="text-[10px] text-slate-400">{customer?.area}</p>
                          </div>
                        </div>
                      </td>
                      <td className="td text-xs font-bold">{money(orderTotal(order))}</td>
                      <td className="td">
                        <Badge tone={order.status === "delivered" ? "brand" : order.status === "canceled" ? "rose" : "sky"} dot={meta.dot}>
                          {meta.short}
                        </Badge>
                      </td>
                      <td className="td text-[11px] text-slate-400">
                        {jDate(order.createdAt)}
                        <span className="mx-1 text-slate-200">•</span>
                        {jTime(order.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card-pad">
          <SectionHead title="پرفروش‌ترین کالاها" subtitle="بر اساس مبلغ فروش" icon="star" />
          <BarList
            rows={products.map((row) => ({
              label: row.product.name,
              sub: `${fa(row.qty)} ${row.product.unit} • ${row.product.category}`,
              value: row.amount,
            }))}
            valueLabel={(value) => compactMoney(value)}
          />
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="card-pad xl:col-span-2">
          <SectionHead
            title={isManager ? "عملکرد تیم فروش" : "مشتریان من"}
            subtitle={isManager ? "میزان تحقق هدف ماهانه" : "مانده حساب و آخرین خرید"}
            icon={isManager ? "users" : "users"}
            action={
              <Link href={isManager ? "/reports" : "/customers"} className="text-[11px] font-semibold text-brand-700">
                جزئیات ←
              </Link>
            }
          />
          {isManager ? (
            <div className="space-y-3">
              {ranking.map((row, index) => (
                <div key={row.person.id} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-[11px] font-bold text-slate-500">
                    {fa(index + 1)}
                  </span>
                  <Avatar name={row.person.name} size="sm" color={row.person.color} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-slate-700">{row.person.name}</p>
                      <p className="shrink-0 text-[11px] font-bold text-slate-600">{compactMoney(row.value)}</p>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <Progress value={row.progress} size="sm" />
                      <span className="w-16 shrink-0 text-[10px] text-slate-400">
                        {fa(row.progress)}٪ هدف
                      </span>
                    </div>
                  </div>
                  <span className="hidden shrink-0 text-[10px] text-slate-400 sm:block">{fa(row.count)} فاکتور</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {myCustomers.slice(0, 4).map((customer) => {
                const debt = customerDebt(state, customer.id);
                const usage = customer.creditLimit ? Math.min(100, Math.round((Math.max(0, debt) / customer.creditLimit) * 100)) : 0;
                return (
                  <Link
                    key={customer.id}
                    href={`/customers/${customer.id}`}
                    className="rounded-2xl border border-slate-100 p-3 transition hover:border-brand-200 hover:bg-brand-25"
                  >
                    <div className="flex items-center gap-2">
                      <Avatar name={customer.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-slate-700">{customer.name}</p>
                        <p className="text-[10px] text-slate-400">{customer.area}</p>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-500">
                      <span>مانده: {compactMoney(Math.max(0, debt))}</span>
                      <span>{fa(usage)}٪ اعتبار</span>
                    </div>
                    <div className="mt-1.5">
                      <Progress value={usage} tone={usage > 85 ? "rose" : "brand"} size="sm" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
          {me ? (
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <InfoRow label="فروشنده" value={me.name} />
              <InfoRow label="تعداد فاکتور" value={fa(perf?.count ?? 0)} />
              <InfoRow label="مطالبات من" value={compactMoney(perf?.debt ?? 0)} />
            </div>
          ) : null}
        </div>

        <div className="card-pad">
          <SectionHead title="گزارش فعالیت‌ها" subtitle="آخرین رویدادهای سامانه" icon="clock" />
          <div className="relative space-y-3 before:absolute before:bottom-2 before:right-[15px] before:top-2 before:w-px before:bg-slate-100">
            {state.activities.slice(0, 6).map((activity) => (
              <div key={activity.id} className="relative flex items-start gap-2.5">
                <span className="z-10 grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-slate-100 bg-white text-brand-600">
                  <Icon name={activityIcon[activity.kind]} className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1 rounded-xl bg-slate-50/70 px-2.5 py-2">
                  <p className="text-[11px] leading-5 text-slate-600">{activity.text}</p>
                  <p className="mt-1 text-[9px] text-slate-400">
                    {activity.actor} • {jDate(activity.at)} {jTime(activity.at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <CustomerForm open={customerFormOpen} onClose={() => setCustomerFormOpen(false)} />
      <OrderForm open={orderFormOpen} onClose={() => setOrderFormOpen(false)} />
    </AppShell>
  );
}
