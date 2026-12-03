"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useCrm } from "@/lib/store/crm-provider";
import { orderTotal, orderUnits } from "@/lib/domain/selectors";
import { fa, jDate, jTime, money, statusMeta } from "@/lib/utils/format";
import { Icon } from "@/components/ui/icons";
import { Badge } from "@/components/ui/primitives";

export default function InvoicePage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { state, ready, setOrderStatus, notify } = useCrm();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!ready || !mounted) {
    return (
      <div className="grid min-h-screen place-items-center bg-sand">
        <p className="text-sm text-slate-500">در حال آماده‌سازی فاکتور…</p>
      </div>
    );
  }

  const order = state.orders.find((row) => row.id === id);
  if (!order) {
    return (
      <div className="grid min-h-screen place-items-center bg-sand px-6">
        <div className="card-pad max-w-md text-center">
          <p className="text-sm font-bold text-slate-700">فاکتور یافت نشد</p>
          <p className="mt-1 text-xs text-slate-400">این فاکتور حذف شده یا شناسه آن معتبر نیست.</p>
          <Link href="/orders" className="btn-primary mt-4 text-xs">
            بازگشت به سفارش‌ها
          </Link>
        </div>
      </div>
    );
  }

  const customer = state.customers.find((row) => row.id === order.customerId);
  const sales = state.salespeople.find((row) => row.id === order.salesId);
  const driver = state.drivers.find((row) => row.id === order.driverId);
  const total = orderTotal(order);
  const units = orderUnits(order);
  const meta = statusMeta[order.status];

  return (
    <div className="min-h-screen bg-sand py-4 sm:py-8">
      <div className="no-print mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4">
        <Link href="/orders" className="btn-outline text-xs">
          <Icon name="arrowRight" className="h-4 w-4" />
          بازگشت به سفارش‌ها
        </Link>
        <div className="flex items-center gap-2">
          {order.status !== "delivered" && order.status !== "canceled" ? (
            <button
              type="button"
              onClick={() => {
                setOrderStatus(order.id, "delivered");
                notify(`فاکتور ${order.code} تحویل مشتری شد.`);
              }}
              className="btn-soft text-xs"
            >
              <Icon name="check" className="h-4 w-4" />
              ثبت تحویل
            </button>
          ) : null}
          <button type="button" onClick={() => window.print()} className="btn-primary text-xs">
            <Icon name="print" className="h-4 w-4" />
            چاپ فاکتور
          </button>
        </div>
      </div>

      <div className="print-sheet mx-auto max-w-4xl rounded-3xl border border-black/5 bg-white p-6 shadow-card sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-slate-200 pb-5">
          <div className="flex items-start gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-700 text-white">
              <Icon name="box" className="h-6 w-6" strokeWidth={2} />
            </span>
            <div>
              <p className="text-lg font-extrabold text-ink">شرکت پخش مواد غذایی پارمیس</p>
              <p className="mt-1 text-[11px] text-slate-500">
                تهران، بزرگراه شهید همت، شهرک صنعتی گلگون، انبار مرکزی پارمیس
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500" dir="ltr">
                021-8899-4412 • info@parmis-food.ir
              </p>
            </div>
          </div>
          <div className="text-left">
            <p className="text-xs font-bold text-slate-400">فاکتور فروش</p>
            <p className="mt-1 font-mono text-xl font-extrabold text-brand-800">{order.code}</p>
            <p className="mt-1 text-[11px] text-slate-500">
              تاریخ: {jDate(order.createdAt)} • {jTime(order.createdAt)}
            </p>
            <Badge tone={order.status === "delivered" ? "brand" : "sky"} dot={meta.dot} className="mt-1.5">
              {meta.label}
            </Badge>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-[10px] font-bold uppercase text-slate-400">مشخصات خریدار</p>
            <p className="mt-1.5 text-sm font-extrabold text-slate-800">{customer?.name}</p>
            <p className="mt-1 text-[11px] leading-5 text-slate-500">{customer?.address}</p>
            <p className="mt-1 text-[11px] text-slate-500">
              مسئول خرید: {customer?.contact || "—"} • تلفن: <span dir="ltr">{customer?.phone}</span>
            </p>
            <p className="mt-1 text-[10px] text-slate-400">کد مشتری: {customer?.code}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-[10px] font-bold uppercase text-slate-400">اطلاعات ارسال</p>
            <div className="mt-2 space-y-1.5 text-[11px] text-slate-500">
              <p>فروشنده: {sales?.name ?? "—"}</p>
              <p>راننده: {driver ? `${driver.name} • ${driver.vehicle}` : "تخصیص داده نشده"}</p>
              <p>تاریخ تحویل: {jDate(order.deliveryDate)}</p>
              <p>شرایط پرداخت: {order.method}</p>
              {order.deliveredAt ? <p>زمان تحویل: {jDate(order.deliveredAt)} {jTime(order.deliveredAt)}</p> : null}
            </div>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[520px] text-right">
            <thead className="bg-brand-700 text-white">
              <tr>
                <th className="rounded-r-xl px-3 py-2.5 text-[11px] font-bold">#</th>
                <th className="px-3 py-2.5 text-[11px] font-bold">شرح کالا</th>
                <th className="px-3 py-2.5 text-[11px] font-bold">واحد</th>
                <th className="px-3 py-2.5 text-[11px] font-bold">تعداد</th>
                <th className="px-3 py-2.5 text-[11px] font-bold">مبلغ واحد</th>
                <th className="rounded-l-xl px-3 py-2.5 text-[11px] font-bold">مبلغ کل</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => {
                const product = state.products.find((row) => row.id === item.productId);
                return (
                  <tr key={`${item.productId}-${index}`} className="border-b border-slate-100">
                    <td className="px-3 py-2.5 text-[11px] text-slate-400">{fa(index + 1)}</td>
                    <td className="px-3 py-2.5">
                      <p className="text-xs font-semibold text-slate-700">{product?.name}</p>
                      <p className="text-[10px] text-slate-400">{product?.brand} • {product?.sku}</p>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-slate-500">{product?.unit}</td>
                    <td className="px-3 py-2.5 text-xs font-bold text-slate-700">{fa(item.qty)}</td>
                    <td className="px-3 py-2.5 text-[11px] text-slate-600">{money(item.price)}</td>
                    <td className="px-3 py-2.5 text-xs font-bold text-slate-800">{money(item.qty * item.price)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex flex-wrap justify-between gap-4">
          <div className="min-w-[220px] flex-1 rounded-2xl border border-slate-200 p-3.5">
            <p className="text-[10px] font-bold text-slate-400">توضیحات</p>
            <p className="mt-1 text-[11px] leading-5 text-slate-500">
              {order.note || customer?.notes || "بدون توضیح."}
            </p>
            <p className="mt-3 text-[10px] text-slate-400">
              جمع اقلام: {fa(units)} واحد در {fa(order.items.length)} ردیف
            </p>
          </div>
          <div className="min-w-[240px] rounded-2xl bg-brand-25 p-4">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>جمع کل</span>
              <span className="font-bold text-slate-700">{money(total)}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
              <span>شرایط پرداخت</span>
              <span>{order.method}</span>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-brand-200 pt-2.5">
              <span className="text-xs font-bold text-brand-900">مبلغ قابل پرداخت</span>
              <span className="text-sm font-extrabold text-brand-900">{money(total)}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-3 text-center text-[10px] text-slate-400">
          <div className="border-t border-dashed border-slate-200 pt-2">مهر و امضای فروشنده</div>
          <div className="border-t border-dashed border-slate-200 pt-2">امضای راننده</div>
          <div className="border-t border-dashed border-slate-200 pt-2">مهر و امضای خریدار</div>
        </div>
        <p className="mt-4 text-center text-[9px] text-slate-400">
          این فاکتور به‌صورت سیستمی توسط CRM پخش پارمیس صادر شده است • شماره پیگیری: {order.code}
        </p>
      </div>
    </div>
  );
}
