"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { CustomerForm } from "@/components/forms/customer-form";
import { OrderForm } from "@/components/forms/order-form";
import { PaymentForm } from "@/components/forms/payment-form";
import { MapView } from "@/components/map/leaflet-map";
import { Avatar, Badge, EmptyState, InfoRow, Progress, SectionHead, Stat } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { useCrm } from "@/lib/store/crm-provider";
import { customerDebt, customerStats } from "@/lib/domain/selectors";
import { compactMoney, expiryTone, fa, jDate, mapsLink, money, statusMeta } from "@/lib/utils/format";

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { state } = useCrm();
  const [formOpen, setFormOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const customer = state.customers.find((row) => row.id === id);
  const owner = state.salespeople.find((person) => person.id === customer?.ownerId);
  const stats = customer ? customerStats(state, customer.id) : null;
  const debt = customer ? Math.max(0, customerDebt(state, customer.id)) : 0;
  const payments = customer ? state.payments.filter((item) => item.customerId === customer.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : [];
  const maxQty = stats?.breakdown[0]?.amount ?? 1;

  return (
    <AppShell
      actions={
        customer ? (
          <div className="flex items-center gap-1.5">
            <Link href="/customers" className="btn-outline px-3 py-2 text-xs">
              <Icon name="arrowRight" className="h-4 w-4" />
              <span className="hidden sm:inline">بازگشت</span>
            </Link>
            <button type="button" onClick={() => setOrderOpen(true)} className="btn-primary px-3 py-2 text-xs">
              <Icon name="cart" className="h-4 w-4" />
              <span className="hidden sm:inline">سفارش جدید</span>
            </button>
          </div>
        ) : null
      }
    >
      {!customer || !stats ? (
        <EmptyState
          icon="users"
          title="مشتری یافت نشد"
          description="این پرونده حذف شده یا در داده‌های نمونه وجود ندارد."
          action={
            <Link href="/customers" className="btn-primary text-xs">
              بازگشت به فهرست مشتریان
            </Link>
          }
        />
      ) : (
        <>
          <div className="card-pad">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Avatar name={customer.name} size="lg" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-ink">{customer.name}</h2>
                    <Badge tone="brand">{customer.type}</Badge>
                    {debt > customer.creditLimit ? <Badge tone="rose">اعتبار مصرف‌شده</Badge> : null}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {customer.code} • عضویت از {jDate(customer.createdAt)} • فروشنده: {owner?.name ?? "—"}
                  </p>
                  <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-slate-600">
                    <Icon name="pin" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                    {customer.address}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 text-slate-600">
                      <Icon name="phone" className="h-3 w-3" />
                      <span dir="ltr">{customer.phone}</span>
                    </span>
                    {customer.contact ? (
                      <span className="rounded-lg bg-slate-50 px-2 py-1 text-slate-600">مسئول خرید: {customer.contact}</span>
                    ) : null}
                    <span className="rounded-lg bg-slate-50 px-2 py-1 font-mono text-[10px] text-slate-500" dir="ltr">
                      {customer.lat.toFixed(4)}, {customer.lng.toFixed(4)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <a href={mapsLink(customer.lat, customer.lng)} target="_blank" rel="noreferrer" className="btn-outline px-3 py-2 text-xs">
                  <Icon name="navigate" className="h-4 w-4" />
                  مسیریابی
                </a>
                <button type="button" onClick={() => setFormOpen(true)} className="btn-outline px-3 py-2 text-xs">
                  <Icon name="edit" className="h-4 w-4" />
                  ویرایش
                </button>
                <button type="button" onClick={() => setPaymentOpen(true)} className="btn-soft px-3 py-2 text-xs">
                  <Icon name="wallet" className="h-4 w-4" />
                  دریافت وجه
                </button>
                <button type="button" onClick={() => setOrderOpen(true)} className="btn-primary px-3 py-2 text-xs">
                  <Icon name="cart" className="h-4 w-4" />
                  سفارش
                </button>
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="خرید کل" value={compactMoney(stats.totalPurchase)} icon="chart" hint={`${fa(stats.units)} واحد کالا`} />
            <Stat label="تعداد فاکتور" value={`${fa(stats.count)} فاکتور`} icon="invoice" tone="sky" hint={`${fa(stats.deliveredCount)} تحویل‌شده`} />
            <Stat label="مانده حساب" value={money(debt)} icon="wallet" tone={debt > 0 ? "amber" : "brand"} hint={`دریافتی: ${compactMoney(stats.paid)}`} />
            <Stat label="میانگین سبد" value={compactMoney(stats.avgBasket)} icon="cart" tone="violet" hint={`${fa(stats.categories)} گروه کالایی`} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <div className="card-pad">
              <SectionHead title="سقف اعتبار" subtitle="مصرف اعتبار بر اساس مانده حساب" icon="wallet" />
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] text-slate-400">سقف مصوب</p>
                  <p className="text-base font-extrabold text-ink">{compactMoney(customer.creditLimit)}</p>
                </div>
                <p className="text-xs font-bold text-slate-500">{fa(stats.creditUsedPct)}٪</p>
              </div>
              <div className="mt-3">
                <Progress value={stats.creditUsedPct} size="lg" tone={stats.creditUsedPct > 90 ? "rose" : stats.creditUsedPct > 70 ? "amber" : "brand"} />
              </div>
              <p className="mt-2 text-[10px] text-slate-400">
                مانده قابل استفاده: {compactMoney(Math.max(0, customer.creditLimit - debt))}
              </p>
              <div className="mt-3 rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-semibold text-slate-500">یادداشت تحویل</p>
                <p className="mt-1 text-[11px] leading-5 text-slate-600">
                  {customer.notes || "یادداشتی برای این مشتری ثبت نشده است."}
                </p>
              </div>
              <div className="mt-3">
                <InfoRow label="آخرین خرید" value={stats.lastOrder ? jDate(stats.lastOrder.createdAt) : "—"} />
                <InfoRow label="تعداد پرداخت" value={`${fa(payments.length)} فقره`} />
              </div>
            </div>

            <div className="card overflow-hidden lg:col-span-2">
              <div className="p-2">
                <MapView
                  pins={[
                    {
                      id: customer.id,
                      lat: customer.lat,
                      lng: customer.lng,
                      title: customer.name,
                      subtitle: customer.area,
                      color: "#147152",
                    },
                  ]}
                  selectedId={customer.id}
                  height={250}
                  zoom={15}
                  className="rounded-2xl"
                />
              </div>
              <div className="border-t border-slate-100 px-4 py-3">
                <p className="text-[11px] leading-5 text-slate-500">
                  موقعیت ثبت‌شده برای مسیریابی راننده استفاده می‌شود. برای تغییر، از دکمه «ویرایش» استفاده کنید.
                </p>
              </div>
            </div>
          </div>

          <div className="card mt-4">
            <div className="p-5">
              <SectionHead
                title="گزارش نوع و تعداد کالاهای خریداری‌شده"
                subtitle="تفکیک بر اساس گروه کالا و تعداد خرید"
                icon="chart"
              />
              {stats.breakdown.length ? (
                <div className="overflow-x-auto scroll-thin">
                  <table className="w-full min-w-[620px]">
                    <thead className="bg-slate-50/80">
                      <tr>
                        <th className="th">کالا</th>
                        <th className="th">گروه</th>
                        <th className="th">تعداد خرید</th>
                        <th className="th">تعداد فاکتور</th>
                        <th className="th">مبلغ خرید</th>
                        <th className="th">سهم</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.breakdown.map((row) => (
                        <tr key={row.product.id} className="border-t border-slate-50">
                          <td className="td">
                            <p className="text-xs font-semibold text-slate-700">{row.product.name}</p>
                            <p className="text-[10px] text-slate-400">
                              {row.product.brand} • {row.product.unit}
                            </p>
                          </td>
                          <td className="td">
                            <Badge tone="slate">{row.product.category}</Badge>
                          </td>
                          <td className="td text-xs font-bold">
                            {fa(row.qty)} <span className="text-[10px] font-normal text-slate-400">{row.product.unit}</span>
                          </td>
                          <td className="td text-xs text-slate-500">{fa(row.orders)}</td>
                          <td className="td text-xs font-bold">{money(row.amount)}</td>
                          <td className="td w-[120px]">
                            <Progress value={(row.amount / maxQty) * 100} size="sm" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState icon="cart" title="خریدی ثبت نشده" description="برای این مشتری هنوز فاکتوری صادر نشده است." />
              )}
            </div>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <div className="card lg:col-span-2">
              <div className="flex items-center justify-between px-5 pt-5">
                <SectionHead title="تاریخچه فاکتورها" subtitle="سفارش‌ها و وضعیت تحویل" icon="invoice" />
                <button type="button" onClick={() => setOrderOpen(true)} className="mb-4 text-[11px] font-semibold text-brand-700">
                  + سفارش جدید
                </button>
              </div>
              <div className="overflow-x-auto scroll-thin">
                <table className="w-full min-w-[560px]">
                  <thead className="bg-slate-50/80">
                    <tr>
                      <th className="th">فاکتور</th>
                      <th className="th">تاریخ</th>
                      <th className="th">اقلام</th>
                      <th className="th">مبلغ</th>
                      <th className="th">وضعیت</th>
                      <th className="th">راننده</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.orders.map((order) => {
                      const meta = statusMeta[order.status];
                      const driver = state.drivers.find((d) => d.id === order.driverId);
                      return (
                        <tr key={order.id} className="row-hover border-t border-slate-50">
                          <td className="td">
                            <Link href={`/invoice/${order.id}`} className="font-mono text-[11px] text-brand-700 hover:underline">
                              {order.code}
                            </Link>
                          </td>
                          <td className="td text-[11px] text-slate-400">{jDate(order.createdAt)}</td>
                          <td className="td text-[11px] text-slate-600">{fa(order.items.length)} ردیف</td>
                          <td className="td text-xs font-bold">{money(order.items.reduce((sum, item) => sum + item.qty * item.price, 0))}</td>
                          <td className="td">
                            <Badge tone={order.status === "delivered" ? "brand" : order.status === "canceled" ? "rose" : "sky"} dot={meta.dot}>
                              {meta.short}
                            </Badge>
                          </td>
                          <td className="td text-[11px] text-slate-500">{driver?.name ?? "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card-pad">
              <SectionHead title="دریافتی‌ها" subtitle="آخرین پرداخت‌های مشتری" icon="wallet" />
              <div className="space-y-2">
                {payments.slice(0, 5).map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5">
                    <div>
                      <p className="text-xs font-bold text-slate-700">{money(payment.amount)}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {payment.method} • {jDate(payment.createdAt)}
                      </p>
                    </div>
                    <Badge tone="brand">
                      <Icon name="check" className="h-3 w-3" />
                      ثبت شده
                    </Badge>
                  </div>
                ))}
                {payments.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">پرداختی ثبت نشده است.</p>
                ) : null}
              </div>
              <button type="button" onClick={() => setPaymentOpen(true)} className="btn-primary mt-3 w-full text-xs">
                <Icon name="plus" className="h-4 w-4" />
                ثبت دریافت جدید
              </button>
              {stats.breakdown[0] ? (
                <div className="mt-3 rounded-xl bg-amber-50/70 p-3">
                  <p className="text-[10px] font-semibold text-amber-700">پیشنهاد سفارش بعدی</p>
                  <p className="mt-1 text-[11px] leading-5 text-amber-800">
                    بر اساس الگوی خرید، «{stats.breakdown[0].product.name}» پرفروش‌ترین کالای این مشتری است.
                  </p>
                  <Badge tone="amber" className="mt-2">
                    <Icon name="clock" className="h-3 w-3" />
                    {stats.breakdown[0].product.expiry ? `انقضا: ${expiryTone(stats.breakdown[0].product.expiry).label}` : "بدون تاریخ انقضا"}
                  </Badge>
                </div>
              ) : null}
            </div>
          </div>

          <CustomerForm open={formOpen} onClose={() => setFormOpen(false)} customer={customer} />
          <OrderForm open={orderOpen} onClose={() => setOrderOpen(false)} customerId={customer.id} />
          <PaymentForm open={paymentOpen} onClose={() => setPaymentOpen(false)} customerId={customer.id} />
        </>
      )}
    </AppShell>
  );
}
