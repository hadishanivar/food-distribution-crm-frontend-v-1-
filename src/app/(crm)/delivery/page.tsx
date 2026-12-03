"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { MapView, type MapPin } from "@/components/map/leaflet-map";
import { Avatar, Badge, EmptyState, Modal, Progress, SectionHead, Stat, cn } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { useCrm } from "@/lib/store/crm-provider";
import { orderTotal, orderUnits, todayRoute } from "@/lib/domain/selectors";
import { compactMoney, fa, jDate, mapsLink, money, statusMeta } from "@/lib/utils/format";
import type { Order } from "@/lib/domain/types";

export default function DeliveryPage() {
  const { state, currentUser, setOrderStatus, assignDriver, notify } = useCrm();
  const isDriver = currentUser?.role === "driver";
  const [driverId, setDriverId] = useState(isDriver ? currentUser?.userId ?? "" : state.drivers[0]?.id ?? "");
  const [confirmTarget, setConfirmTarget] = useState<Order | null>(null);

  useEffect(() => {
    if (isDriver && currentUser) setDriverId(currentUser.userId);
    else if (!isDriver && !state.drivers.some((driver) => driver.id === driverId)) {
      setDriverId(state.drivers[0]?.id ?? "");
    }
  }, [isDriver, currentUser, driverId, state.drivers]);

  const driver = state.drivers.find((row) => row.id === driverId);
  const stops = useMemo(() => (driverId ? todayRoute(state, driverId) : []), [state, driverId]);
  const unassigned = state.orders.filter(
    (order) => !order.driverId && ["confirmed", "loaded", "delivering"].includes(order.status),
  );
  const deliveredToday = state.orders.filter(
    (order) =>
      order.driverId === driverId &&
      order.status === "delivered" &&
      order.deliveredAt &&
      new Date(order.deliveredAt).toDateString() === new Date().toDateString(),
  );

  const pins = useMemo<MapPin[]>(() => {
    const result: MapPin[] = [];
    stops.forEach((order, index) => {
      const customer = state.customers.find((row) => row.id === order.customerId);
      if (!customer) return;
      result.push({
        id: order.id,
        lat: customer.lat,
        lng: customer.lng,
        title: `${index + 1}. ${customer.name}`,
        subtitle: `${customer.area} • ${order.code}`,
        color: order.status === "delivering" ? "#d97706" : "#0f5a43",
        badge: String(index + 1),
      });
    });
    return result;
  }, [stops, state.customers]);

  const totalUnits = stops.reduce((sum, order) => sum + orderUnits(order), 0);
  const totalValue = stops.reduce((sum, order) => sum + orderTotal(order), 0);
  const cashToCollect = stops.filter((order) => order.method === "نقدی").reduce((sum, order) => sum + orderTotal(order), 0);
  const capacity = driver?.capacity ?? 1200;

  const startRoute = () => {
    const loaded = stops.filter((order) => order.status === "loaded");
    if (!loaded.length) {
      notify("فاکتور بارگیری‌شده‌ای برای شروع مسیر وجود ندارد.", "info");
      return;
    }
    loaded.forEach((order) => setOrderStatus(order.id, "delivering"));
    notify(`مسیر ${driver?.name} با ${fa(loaded.length)} توقف آغاز شد.`);
  };

  return (
    <AppShell
      actions={
        <div className="flex items-center gap-1.5">
          {!isDriver ? (
            <Link href="/orders" className="btn-outline px-3 py-2 text-xs">
              <Icon name="invoice" className="h-4 w-4" />
              <span className="hidden sm:inline">فاکتورها</span>
            </Link>
          ) : null}
          <button type="button" onClick={startRoute} className="btn-primary px-3 py-2 text-xs">
            <Icon name="route" className="h-4 w-4" />
            شروع مسیر
          </button>
        </div>
      }
    >
      {!isDriver ? (
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          {state.drivers.map((row) => {
            const route = todayRoute(state, row.id);
            const active = row.id === driverId;
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => setDriverId(row.id)}
                className={cn(
                  "card-pad text-right transition",
                  active ? "ring-2 ring-brand-500/40" : "hover:border-brand-200",
                )}
              >
                <div className="flex items-center gap-2.5">
                  <Avatar name={row.name} color={row.color} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-800">{row.name}</p>
                    <p className="truncate text-[10px] text-slate-400">
                      {row.vehicle} • {row.plate}
                    </p>
                  </div>
                  {active ? (
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-600 text-white">
                      <Icon name="check" className="h-3.5 w-3.5" />
                    </span>
                  ) : null}
                </div>
                <div className="mt-3 flex items-center justify-between text-[10px] text-slate-500">
                  <span>{fa(route.length)} توقف</span>
                  <span className="font-semibold">{compactMoney(route.reduce((sum, order) => sum + orderTotal(order), 0))}</span>
                </div>
                <div className="mt-1.5">
                  <Progress value={route.length ? Math.min(100, (route.filter((o) => o.status === "delivering").length / route.length) * 100) : 0} size="sm" />
                </div>
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="توقف‌های امروز" value={`${fa(stops.length)} مقصد`} icon="route" hint={`${fa(totalUnits)} واحد بار`} />
        <Stat label="ارزش بار" value={compactMoney(totalValue)} icon="box" tone="sky" hint={`ظرفیت ${fa(capacity)} واحد`} />
        <Stat label="وجه نقد در محل" value={compactMoney(cashToCollect)} icon="wallet" tone="amber" hint="فاکتورهای نقدی" />
        <Stat label="تحویل‌شده امروز" value={`${fa(deliveredToday.length)} فاکتور`} icon="check" tone="brand" hint={compactMoney(deliveredToday.reduce((sum, order) => sum + orderTotal(order), 0))} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="card p-2">
          <MapView
            pins={pins}
            route={pins}
            selectedId={stops[0]?.id ?? null}
            height={430}
            className="rounded-2xl"
            showLocate
            onSelect={(id) => {
              const order = stops.find((row) => row.id === id);
              if (!order) return;
              const element = document.getElementById(`stop-${order.id}`);
              element?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
          />
        </div>

        <div className="card-pad">
          <SectionHead title="مشخصات راننده و بار" subtitle="ظرفیت و وضعیت مسیر" icon="truck" />
          {driver ? (
            <>
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                <Avatar name={driver.name} color={driver.color} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-ink">{driver.name}</p>
                  <p className="text-[10px] text-slate-400">{driver.vehicle}</p>
                  <p className="mt-1 font-mono text-[10px] text-slate-500">{driver.plate}</p>
                </div>
                <a href={`tel:${driver.phone}`} className="grid h-9 w-9 place-items-center rounded-xl bg-white text-brand-700 shadow-sm">
                  <Icon name="phone" className="h-4 w-4" />
                </a>
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500">
                  <span>استفاده از ظرفیت خودرو</span>
                  <span className="font-bold">{fa(Math.min(100, Math.round((totalUnits / capacity) * 100)))}٪</span>
                </div>
                <Progress value={Math.min(100, (totalUnits / capacity) * 100)} size="lg" tone={totalUnits / capacity > 0.9 ? "amber" : "brand"} />
                <p className="mt-1 text-[10px] text-slate-400">
                  {fa(totalUnits)} واحد از {fa(capacity)} واحد ظرفیت
                </p>
              </div>

              <div className="mt-4 space-y-2">
                {stops.map((order, index) => (
                  <div key={order.id} className="flex items-center gap-2 rounded-xl border border-slate-100 p-2.5">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-brand-600 text-[10px] font-bold text-white">
                      {fa(index + 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-slate-700">
                        {state.customers.find((customer) => customer.id === order.customerId)?.name}
                      </p>
                      <p className="text-[9px] text-slate-400">{order.code} • {order.method}</p>
                    </div>
                    <span className="text-[10px] font-bold text-slate-600">{money(orderTotal(order))}</span>
                  </div>
                ))}
                {stops.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 py-6 text-center text-xs text-slate-400">
                    برای این راننده بار فعالی ثبت نشده است.
                  </p>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          <SectionHead title="بار هر مقصد" subtitle="ترتیب تحویل و اقلامی که باید تخلیه شود" icon="box" />
          {stops.length === 0 ? (
            <EmptyState icon="truck" title="باری برای این راننده ثبت نشده" description="از صفحه سفارش‌ها، راننده را به فاکتورها تخصیص دهید." />
          ) : (
            stops.map((order, index) => {
              const customer = state.customers.find((row) => row.id === order.customerId);
              const meta = statusMeta[order.status];
              return (
                <div key={order.id} id={`stop-${order.id}`} className="card-pad">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-700 text-xs font-bold text-white">
                        {fa(index + 1)}
                      </span>
                      <div>
                        <Link href={`/customers/${customer?.id}`} className="text-sm font-bold text-slate-800 hover:text-brand-700">
                          {customer?.name}
                        </Link>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {order.code} • {customer?.type} • {customer?.area}
                        </p>
                        <p className="mt-1 max-w-md text-[11px] leading-5 text-slate-500">{customer?.address}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <Badge tone={order.status === "delivering" ? "amber" : "sky"} dot={meta.dot}>
                        {meta.short}
                      </Badge>
                      <span className="text-[10px] text-slate-400">تحویل: {jDate(order.deliveryDate)}</span>
                    </div>
                  </div>

                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-100">
                    <table className="w-full">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-3 py-2 text-right text-[10px] font-semibold text-slate-400">کالا</th>
                          <th className="px-3 py-2 text-center text-[10px] font-semibold text-slate-400">تعداد</th>
                          <th className="px-3 py-2 text-left text-[10px] font-semibold text-slate-400">مبلغ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.items.map((item) => {
                          const product = state.products.find((row) => row.id === item.productId);
                          return (
                            <tr key={item.productId} className="border-t border-slate-50">
                              <td className="px-3 py-2 text-[11px] text-slate-600">{product?.name}</td>
                              <td className="px-3 py-2 text-center text-[11px] font-bold text-slate-700">
                                {fa(item.qty)} <span className="text-[9px] font-normal text-slate-400">{product?.unit}</span>
                              </td>
                              <td className="px-3 py-2 text-left text-[10px] text-slate-500">{money(item.qty * item.price)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge tone={order.method === "نقدی" ? "amber" : "slate"}>
                        <Icon name="wallet" className="h-3 w-3" />
                        {order.method === "نقدی" ? `دریافت نقدی: ${money(orderTotal(order))}` : order.method}
                      </Badge>
                      <span className="text-[10px] text-slate-400">{fa(orderUnits(order))} واحد</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <a href={`tel:${customer?.phone}`} className="btn-outline px-2.5 py-1.5 text-[10px]">
                        <Icon name="phone" className="h-3 w-3" />
                        تماس
                      </a>
                      <a
                        href={mapsLink(customer?.lat ?? 0, customer?.lng ?? 0)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-outline px-2.5 py-1.5 text-[10px]"
                      >
                        <Icon name="navigate" className="h-3 w-3" />
                        مسیریابی
                      </a>
                      <Link href={`/invoice/${order.id}`} className="btn-outline px-2.5 py-1.5 text-[10px]">
                        <Icon name="print" className="h-3 w-3" />
                        فاکتور
                      </Link>
                      {order.status === "loaded" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setOrderStatus(order.id, "delivering");
                            notify(`مسیر توقف ${index + 1} آغاز شد.`);
                          }}
                          className="btn-soft px-2.5 py-1.5 text-[10px]"
                        >
                          <Icon name="truck" className="h-3 w-3" />
                          شروع مسیر
                        </button>
                      ) : null}
                      {order.status !== "delivered" ? (
                        <button type="button" onClick={() => setConfirmTarget(order)} className="btn-primary px-2.5 py-1.5 text-[10px]">
                          <Icon name="check" className="h-3 w-3" />
                          تأیید تحویل
                        </button>
                      ) : (
                        <Badge tone="brand">
                          <Icon name="check" className="h-3 w-3" />
                          تحویل شد
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="space-y-4">
          <div className="card-pad">
            <SectionHead title="فاکتورهای بدون راننده" subtitle="نیازمند تخصیص برای ارسال" icon="alert" />
            <div className="space-y-2">
              {unassigned.slice(0, 5).map((order) => {
                const customer = state.customers.find((row) => row.id === order.customerId);
                return (
                  <div key={order.id} className="rounded-xl border border-amber-100 bg-amber-50/50 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-bold text-slate-700">{customer?.name}</p>
                        <p className="text-[10px] text-slate-400">
                          {order.code} • {money(orderTotal(order))}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!driverId) return;
                          assignDriver(order.id, driverId);
                          notify(`فاکتور ${order.code} به ${driver?.name} تخصیص یافت.`);
                        }}
                        className="btn-soft shrink-0 px-2 py-1 text-[10px]"
                      >
                        <Icon name="plus" className="h-3 w-3" />
                        افزودن به مسیر
                      </button>
                    </div>
                  </div>
                );
              })}
              {unassigned.length === 0 ? (
                <p className="rounded-xl bg-brand-25 py-5 text-center text-[11px] text-brand-700">
                  همه فاکتورهای فعال راننده دارند.
                </p>
              ) : null}
            </div>
          </div>

          <div className="card-pad">
            <SectionHead title="تحویل‌شده امروز" subtitle="توقف‌های تکمیل‌شده این راننده" icon="check" />
            <div className="space-y-2">
              {deliveredToday.map((order) => (
                <div key={order.id} className="flex items-center gap-2 rounded-xl border border-brand-100 bg-brand-25/60 p-2.5">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-600 text-white">
                    <Icon name="check" className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold text-slate-700">
                      {state.customers.find((customer) => customer.id === order.customerId)?.name}
                    </p>
                    <p className="text-[9px] text-slate-400">
                      {order.code} • {money(orderTotal(order))}
                    </p>
                  </div>
                </div>
              ))}
              {deliveredToday.length === 0 ? (
                <p className="py-4 text-center text-[11px] text-slate-400">هنوز تحویلی ثبت نشده است.</p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="تأیید تحویل بار"
        subtitle={confirmTarget ? `فاکتور ${confirmTarget.code}` : ""}
        width="max-w-md"
        footer={
          <>
            <button type="button" className="btn-ghost" onClick={() => setConfirmTarget(null)}>
              انصراف
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                if (!confirmTarget) return;
                setOrderStatus(confirmTarget.id, "delivered");
                notify(`تحویل فاکتور ${confirmTarget.code} ثبت شد و موجودی انبار به‌روزرسانی گردید.`);
                setConfirmTarget(null);
              }}
            >
              <Icon name="check" className="h-4 w-4" />
              تأیید نهایی تحویل
            </button>
          </>
        }
      >
        {confirmTarget ? (
          <div className="space-y-3 text-xs text-slate-600">
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="font-bold text-slate-800">
                {state.customers.find((customer) => customer.id === confirmTarget.customerId)?.name}
              </p>
              <p className="mt-1 text-[11px] leading-5">
                {state.customers.find((customer) => customer.id === confirmTarget.customerId)?.address}
              </p>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2">
              <span>تعداد اقلام</span>
              <span className="font-bold text-slate-700">{fa(confirmTarget.items.length)} ردیف</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2">
              <span>مبلغ فاکتور</span>
              <span className="font-bold text-slate-700">{money(orderTotal(confirmTarget))}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2">
              <span>شرایط پرداخت</span>
              <span className="font-bold text-slate-700">{confirmTarget.method}</span>
            </div>
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-700">
              با تأیید، فاکتور «تحویل شده» می‌شود، موجودی انبار کسر می‌گردد و مبلغ به مانده حساب مشتری اضافه می‌شود.
            </p>
          </div>
        ) : null}
      </Modal>
    </AppShell>
  );
}
