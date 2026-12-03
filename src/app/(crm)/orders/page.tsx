"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { OrderForm } from "@/components/forms/order-form";
import { Avatar, Badge, EmptyState, Modal, Stat, Tabs, cn } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { useCrm } from "@/lib/store/crm-provider";
import { orderTotal, orderUnits, statusCounts, visibleOrders } from "@/lib/domain/selectors";
import { compactMoney, fa, jDate, methodOptions, money, statusMeta } from "@/lib/utils/format";
import type { Order, OrderStatus } from "@/lib/domain/types";

type TabKey = "all" | OrderStatus;

export default function OrdersPage() {
  const { state, currentUser, setOrderStatus, assignDriver, notify } = useCrm();
  const [tab, setTab] = useState<TabKey>("all");
  const [term, setTerm] = useState("");
  const [orderOpen, setOrderOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<Order | null>(null);
  const [assignDriverId, setAssignDriverId] = useState<string>("");

  const orders = useMemo(() => visibleOrders(state).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [state]);
  const counts = useMemo(() => statusCounts(orders), [orders]);

  const filtered = useMemo(() => {
    let rows = orders;
    if (tab !== "all") rows = rows.filter((order) => order.status === tab);
    const search = term.trim();
    if (search) {
      rows = rows.filter((order) => {
        const customer = state.customers.find((row) => row.id === order.customerId);
        return order.code.includes(search) || (customer?.name.includes(search) ?? false) || (customer?.area?.includes(search) ?? false);
      });
    }
    return rows;
  }, [orders, tab, term, state.customers]);

  const totalValue = orders.filter((order) => order.status !== "canceled").reduce((sum, order) => sum + orderTotal(order), 0);
  const openOrders = orders.filter((order) => ["draft", "confirmed", "loaded", "delivering"].includes(order.status));
  const todayDelivered = orders.filter(
    (order) => order.status === "delivered" && order.deliveredAt && new Date(order.deliveredAt).toDateString() === new Date().toDateString(),
  );

  const nextAction = (order: Order): { label: string; next: OrderStatus; icon: "check" | "truck" | "route" } | null => {
    if (order.status === "draft") return { label: "تایید و رزرو", next: "confirmed", icon: "check" };
    if (order.status === "confirmed") return { label: "بارگیری", next: "loaded", icon: "check" };
    if (order.status === "loaded") return { label: "شروع مسیر", next: "delivering", icon: "truck" };
    if (order.status === "delivering") return { label: "تحویل شد", next: "delivered", icon: "route" };
    return null;
  };

  const advance = (order: Order) => {
    const action = nextAction(order);
    if (!action) return;
    setOrderStatus(order.id, action.next);
    if (action.next === "confirmed") notify(`فاکتور ${order.code} تایید و موجودی رزرو شد.`);
    else if (action.next === "loaded") notify(`فاکتور ${order.code} آماده و بارگیری شد.`);
    else if (action.next === "delivering") notify(`مسیر فاکتور ${order.code} آغاز شد.`);
    else notify(`فاکتور ${order.code} تحویل شد و از موجودی کسر گردید.`);
  };

  return (
    <AppShell
      actions={
        <div className="flex items-center gap-1.5">
          <Link href="/delivery" className="btn-outline px-3 py-2 text-xs">
            <Icon name="truck" className="h-4 w-4" />
            <span className="hidden sm:inline">ارسال و مسیر</span>
          </Link>
          <button type="button" onClick={() => setOrderOpen(true)} className="btn-primary px-3 py-2 text-xs">
            <Icon name="plus" className="h-4 w-4" />
            <span className="hidden sm:inline">سفارش جدید</span>
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="ارزش کل فاکتورها" value={compactMoney(totalValue)} icon="invoice" hint={`${fa(orders.length)} فاکتور`} />
        <Stat label="سفارش‌های در جریان" value={`${fa(openOrders.length)} فاکتور`} icon="clock" tone="sky" hint={compactMoney(openOrders.reduce((sum, order) => sum + orderTotal(order), 0))} />
        <Stat label="تحویل امروز" value={`${fa(todayDelivered.length)} فاکتور`} icon="check" tone="brand" hint={compactMoney(todayDelivered.reduce((sum, order) => sum + orderTotal(order), 0))} />
        <Stat
          label="میانگین فاکتور"
          value={compactMoney(orders.length ? totalValue / orders.length : 0)}
          icon="chart"
          tone="violet"
          hint={`${fa(orders.reduce((sum, order) => sum + orderUnits(order), 0))} واحد کالا`}
        />
      </div>

      <div className="card mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="scroll-thin w-full overflow-x-auto pb-1">
            <Tabs
              items={[
                { key: "all", label: "همه", count: orders.length },
                { key: "confirmed", label: "تایید شده", count: counts.confirmed },
                { key: "loaded", label: "بارگیری", count: counts.loaded },
                { key: "delivering", label: "در مسیر", count: counts.delivering },
                { key: "delivered", label: "تحویل شده", count: counts.delivered },
                { key: "draft", label: "پیش‌نویس", count: counts.draft },
                { key: "canceled", label: "لغو", count: counts.canceled },
              ]}
              value={tab}
              onChange={(key) => setTab(key as TabKey)}
            />
          </div>
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Icon name="search" className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pr-9"
              placeholder="جستجوی شماره فاکتور یا مشتری…"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="hidden overflow-x-auto scroll-thin lg:block">
          <table className="w-full min-w-[980px]">
            <thead className="bg-slate-50/80">
              <tr>
                <th className="th">فاکتور</th>
                <th className="th">مشتری</th>
                {currentUser?.role !== "sales" ? <th className="th">فروشنده</th> : null}
                <th className="th">اقلام</th>
                <th className="th">مبلغ</th>
                <th className="th">وضعیت</th>
                <th className="th">راننده</th>
                <th className="th">تاریخ</th>
                <th className="th">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => {
                const customer = state.customers.find((row) => row.id === order.customerId);
                const sales = state.salespeople.find((row) => row.id === order.salesId);
                const driver = state.drivers.find((row) => row.id === order.driverId);
                const meta = statusMeta[order.status];
                const action = nextAction(order);
                return (
                  <tr key={order.id} className="row-hover border-t border-slate-50">
                    <td className="td">
                      <Link href={`/invoice/${order.id}`} className="font-mono text-[11px] font-bold text-brand-700 hover:underline">
                        {order.code}
                      </Link>
                      <p className="mt-0.5 text-[10px] text-slate-400">{order.method}</p>
                    </td>
                    <td className="td">
                      <div className="flex items-center gap-2">
                        <Avatar name={customer?.name ?? "?"} size="sm" />
                        <div className="min-w-0">
                          <Link href={`/customers/${customer?.id}`} className="block truncate text-xs font-semibold text-slate-700 hover:text-brand-700">
                            {customer?.name}
                          </Link>
                          <p className="text-[10px] text-slate-400">{customer?.area}</p>
                        </div>
                      </div>
                    </td>
                    {currentUser?.role !== "sales" ? (
                      <td className="td text-[11px] text-slate-500">{sales?.name ?? "—"}</td>
                    ) : null}
                    <td className="td">
                      <span className="text-xs font-semibold text-slate-600">{fa(order.items.length)} ردیف</span>
                      <p className="text-[10px] text-slate-400">{fa(orderUnits(order))} واحد</p>
                    </td>
                    <td className="td text-xs font-bold">{money(orderTotal(order))}</td>
                    <td className="td">
                      <Badge tone={order.status === "delivered" ? "brand" : order.status === "canceled" ? "rose" : "sky"} dot={meta.dot}>
                        {meta.short}
                      </Badge>
                    </td>
                    <td className="td">
                      <button
                        type="button"
                        onClick={() => {
                          setAssignTarget(order);
                          setAssignDriverId(order.driverId ?? "");
                        }}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold transition",
                          driver ? "bg-slate-100 text-slate-600 hover:bg-slate-200" : "bg-amber-50 text-amber-700 hover:bg-amber-100",
                        )}
                      >
                        <Icon name="truck" className="h-3 w-3" />
                        {driver?.name ?? "تخصیص راننده"}
                      </button>
                    </td>
                    <td className="td text-[11px] text-slate-400">{jDate(order.createdAt)}</td>
                    <td className="td">
                      <div className="flex items-center gap-1.5">
                        {action ? (
                          <button type="button" onClick={() => advance(order)} className="btn-soft px-2 py-1.5 text-[10px]">
                            <Icon name={action.icon} className="h-3 w-3" />
                            {action.label}
                          </button>
                        ) : null}
                        <Link
                          href={`/invoice/${order.id}`}
                          target="_blank"
                          className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-brand-300 hover:text-brand-700"
                          title="فاکتور و چاپ"
                        >
                          <Icon name="print" className="h-3.5 w-3.5" />
                        </Link>
                        {order.status === "draft" || order.status === "confirmed" || order.status === "loaded" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setOrderStatus(order.id, "canceled");
                              notify(`فاکتور ${order.code} لغو شد.`, "info");
                            }}
                            className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:text-rose-500"
                            title="لغو"
                          >
                            <Icon name="close" className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid gap-3 p-3 lg:hidden">
          {filtered.map((order) => {
            const customer = state.customers.find((row) => row.id === order.customerId);
            const driver = state.drivers.find((row) => row.id === order.driverId);
            const meta = statusMeta[order.status];
            const action = nextAction(order);
            return (
              <div key={order.id} className="rounded-2xl border border-slate-100 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] font-bold text-brand-700">{order.code}</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-700">{customer?.name}</p>
                    <p className="text-[10px] text-slate-400">
                      {customer?.area} • {jDate(order.createdAt)}
                    </p>
                  </div>
                  <Badge tone={order.status === "delivered" ? "brand" : order.status === "canceled" ? "rose" : "sky"} dot={meta.dot}>
                    {meta.short}
                  </Badge>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    {fa(order.items.length)} ردیف • {fa(orderUnits(order))} واحد
                  </span>
                  <span className="font-bold text-slate-700">{money(orderTotal(order))}</span>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {action ? (
                    <button type="button" onClick={() => advance(order)} className="btn-soft px-2 py-1.5 text-[10px]">
                      <Icon name={action.icon} className="h-3 w-3" />
                      {action.label}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setAssignTarget(order);
                      setAssignDriverId(order.driverId ?? "");
                    }}
                    className="btn-outline px-2 py-1.5 text-[10px]"
                  >
                    <Icon name="truck" className="h-3 w-3" />
                    {driver?.name ?? "راننده"}
                  </button>
                  <Link href={`/invoice/${order.id}`} className="btn-outline px-2 py-1.5 text-[10px]">
                    <Icon name="print" className="h-3 w-3" />
                    فاکتور
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState icon="cart" title="فاکتوری با این شرایط نیست" description="فیلتر وضعیت یا عبارت جستجو را تغییر دهید." />
          </div>
        ) : null}
      </div>

      <OrderForm open={orderOpen} onClose={() => setOrderOpen(false)} />

      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title="تخصیص راننده به فاکتور"
        subtitle={assignTarget ? `${assignTarget.code} • ${state.customers.find((c) => c.id === assignTarget.customerId)?.name}` : ""}
        width="max-w-lg"
        footer={
          <>
            <button type="button" className="btn-ghost" onClick={() => setAssignTarget(null)}>
              انصراف
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                if (!assignTarget) return;
                assignDriver(assignTarget.id, assignDriverId || null);
                notify(
                  assignDriverId
                    ? `راننده برای فاکتور ${assignTarget.code} ثبت شد.`
                    : `راننده فاکتور ${assignTarget.code} حذف شد.`,
                  "info",
                );
                setAssignTarget(null);
              }}
            >
              <Icon name="truck" className="h-4 w-4" />
              ذخیره تخصیص
            </button>
          </>
        }
      >
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setAssignDriverId("")}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-2xl border p-3 text-right transition",
              assignDriverId === "" ? "border-rose-300 bg-rose-50" : "border-slate-200 hover:border-slate-300",
            )}
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-slate-400">
              <Icon name="close" className="h-4 w-4" />
            </span>
            <span className="text-xs font-semibold text-slate-600">بدون راننده (در انتظار تخصیص)</span>
          </button>
          {state.drivers.map((driver) => (
            <button
              key={driver.id}
              type="button"
              onClick={() => setAssignDriverId(driver.id)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-2xl border p-3 text-right transition",
                assignDriverId === driver.id ? "border-brand-400 bg-brand-50" : "border-slate-200 hover:border-brand-300",
              )}
            >
              <Avatar name={driver.name} color={driver.color} />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-slate-700">{driver.name}</span>
                <span className="block text-[10px] text-slate-400">
                  {driver.vehicle} • {driver.plate}
                </span>
              </span>
              {assignDriverId === driver.id ? (
                <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-600 text-white">
                  <Icon name="check" className="h-3 w-3" />
                </span>
              ) : null}
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-[10px] leading-5 text-slate-500">
          شرایط پرداخت فاکتور: <span className="font-bold text-slate-700">{assignTarget?.method}</span> — در صورت نقدی بودن،
          راننده مبلغ را در محل دریافت می‌کند.
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {methodOptions.map((method) => (
            <span key={method} className="badge bg-slate-100 text-slate-500">
              {method}
            </span>
          ))}
        </div>
      </Modal>
    </AppShell>
  );
}
