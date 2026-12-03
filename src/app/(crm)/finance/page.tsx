"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { BarList } from "@/components/ui/charts";
import { PaymentForm } from "@/components/forms/payment-form";
import { Avatar, Badge, EmptyState, Progress, SectionHead, Stat } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { useCrm } from "@/lib/store/crm-provider";
import { agingBuckets, customerDebt, totalDebt, visibleCustomers } from "@/lib/domain/selectors";
import { compactMoney, fa, jDate, money } from "@/lib/utils/format";

export default function FinancePage() {
  const { state, currentUser } = useCrm();
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentCustomer, setPaymentCustomer] = useState<string | null>(null);

  const customers = useMemo(() => visibleCustomers(state), [state]);
  const ownedIds = useMemo(() => new Set(customers.map((customer) => customer.id)), [customers]);

  const debtors = useMemo(
    () =>
      customers
        .map((customer) => {
          const debt = Math.max(0, customerDebt(state, customer.id));
          const lastPayment = state.payments
            .filter((payment) => payment.customerId === customer.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
          return {
            customer,
            debt,
            usage: customer.creditLimit ? Math.min(100, Math.round((debt / customer.creditLimit) * 100)) : 0,
            lastPayment,
          };
        })
        .filter((row) => row.debt > 0)
        .sort((a, b) => b.debt - a.debt),
    [customers, state],
  );

  const payments = useMemo(
    () => state.payments.filter((payment) => ownedIds.has(payment.customerId)).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.payments, ownedIds],
  );

  const now = new Date();
  const monthPayments = payments.filter((payment) => new Date(payment.createdAt).getMonth() === now.getMonth() && new Date(payment.createdAt).getFullYear() === now.getFullYear());
  const totalReceivedMonth = monthPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const totalReceived = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const debt = currentUser?.role === "sales" ? debtors.reduce((sum, row) => sum + row.debt, 0) : totalDebt(state);
  const overLimit = debtors.filter((row) => row.usage >= 100).length;
  const availableCredit = customers.reduce((sum, customer) => sum + Math.max(0, customer.creditLimit - Math.max(0, customerDebt(state, customer.id))), 0);
  const aging = useMemo(() => agingBuckets(state), [state]);

  const openPayment = (customerId?: string) => {
    setPaymentCustomer(customerId ?? null);
    setPaymentOpen(true);
  };

  return (
    <AppShell
      actions={
        <button type="button" onClick={() => openPayment()} className="btn-primary px-3 py-2 text-xs">
          <Icon name="wallet" className="h-4 w-4" />
          <span className="hidden sm:inline">ثبت دریافت وجه</span>
        </button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="کل مطالبات" value={compactMoney(debt)} icon="wallet" tone="amber" hint={`${fa(debtors.length)} حساب باز`} />
        <Stat label="دریافتی این ماه" value={compactMoney(totalReceivedMonth)} icon="check" tone="brand" hint={`${fa(monthPayments.length)} فقره پرداخت`} />
        <Stat label="اعتبار آزاد مشتریان" value={compactMoney(availableCredit)} icon="shield" tone="sky" hint="قابل فروش اعتباری" />
        <Stat label="بیش از سقف اعتبار" value={`${fa(overLimit)} مشتری`} icon="alert" tone="rose" hint="نیازمند پیگیری فوری" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card-pad lg:col-span-2">
          <SectionHead title="گزارش بدهکاران" subtitle="مانده حساب، مصرف اعتبار و آخرین پرداخت" icon="users" />
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[720px]">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="th">مشتری</th>
                  {currentUser?.role !== "sales" ? <th className="th">فروشنده</th> : null}
                  <th className="th">مانده حساب</th>
                  <th className="th">مصرف اعتبار</th>
                  <th className="th">آخرین پرداخت</th>
                  <th className="th">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {debtors.map((row) => {
                  const owner = state.salespeople.find((person) => person.id === row.customer.ownerId);
                  return (
                    <tr key={row.customer.id} className="row-hover border-t border-slate-50">
                      <td className="td">
                        <div className="flex items-center gap-2">
                          <Avatar name={row.customer.name} size="sm" />
                          <div className="min-w-0">
                            <Link href={`/customers/${row.customer.id}`} className="block truncate text-xs font-semibold text-slate-700 hover:text-brand-700">
                              {row.customer.name}
                            </Link>
                            <p className="text-[10px] text-slate-400">{row.customer.area}</p>
                          </div>
                        </div>
                      </td>
                      {currentUser?.role !== "sales" ? (
                        <td className="td text-[11px] text-slate-500">{owner?.name ?? "—"}</td>
                      ) : null}
                      <td className="td text-xs font-bold text-slate-800">{money(row.debt)}</td>
                      <td className="td w-[140px]">
                        <div className="mb-1 flex items-center justify-between text-[10px] text-slate-400">
                          <span>{fa(row.usage)}٪</span>
                          <span>{compactMoney(row.customer.creditLimit)}</span>
                        </div>
                        <Progress value={row.usage} size="sm" tone={row.usage >= 100 ? "rose" : row.usage > 75 ? "amber" : "brand"} />
                      </td>
                      <td className="td text-[11px] text-slate-400">
                        {row.lastPayment ? `${jDate(row.lastPayment.createdAt)} • ${compactMoney(row.lastPayment.amount)}` : "بدون پرداخت"}
                      </td>
                      <td className="td">
                        <button
                          type="button"
                          onClick={() => openPayment(row.customer.id)}
                          className="btn-soft px-2.5 py-1.5 text-[10px]"
                        >
                          <Icon name="wallet" className="h-3 w-3" />
                          دریافت
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {debtors.length === 0 ? (
            <div className="mt-3">
              <EmptyState icon="check" title="مطالبات باز وجود ندارد" description="همه مشتریان تسویه کرده‌اند." />
            </div>
          ) : null}
        </div>

        <div className="card-pad">
          <SectionHead title="سنین مطالبات" subtitle="تفکیک مانده حساب بر اساس عمر فاکتور" icon="clock" />
          <BarList
            rows={aging.buckets.map((bucket) => ({ label: bucket.label, value: bucket.amount, color: bucket.color }))}
            valueLabel={(value) => compactMoney(value)}
          />
          <div className="mt-4 rounded-2xl bg-brand-25 p-3">
            <div className="flex items-center justify-between text-[11px] text-brand-900">
              <span>جمع مطالبات جاری</span>
              <span className="font-extrabold">{compactMoney(aging.total)}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
              <div className="h-full w-2/3 rounded-full bg-brand-500" />
            </div>
            <p className="mt-2 text-[10px] leading-5 text-brand-800/80">
              پیشنهاد: مطالبات بالای ۶۰ روز با اولویت تماس فروشنده مسئول پیگیری شود.
            </p>
          </div>
          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-[11px]">
              <span className="text-slate-500">کل دریافتی ثبت‌شده</span>
              <span className="font-bold text-slate-700">{compactMoney(totalReceived)}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-[11px]">
              <span className="text-slate-500">تعداد پرداخت‌ها</span>
              <span className="font-bold text-slate-700">{fa(payments.length)} فقره</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card mt-4">
        <div className="flex items-center justify-between px-5 pt-5">
          <SectionHead title="آخرین دریافت‌ها" subtitle="سابقه وصول وجه از مشتریان" icon="wallet" />
          <button type="button" onClick={() => openPayment()} className="mb-4 text-[11px] font-semibold text-brand-700">
            + ثبت دریافت
          </button>
        </div>
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full min-w-[680px]">
            <thead className="bg-slate-50/80">
              <tr>
                <th className="th">مشتری</th>
                <th className="th">مبلغ</th>
                <th className="th">روش</th>
                {currentUser?.role !== "sales" ? <th className="th">فروشنده</th> : null}
                <th className="th">تاریخ</th>
                <th className="th">توضیح</th>
              </tr>
            </thead>
            <tbody>
              {payments.slice(0, 10).map((payment) => {
                const customer = state.customers.find((row) => row.id === payment.customerId);
                const sales = state.salespeople.find((row) => row.id === payment.salesId);
                return (
                  <tr key={payment.id} className="row-hover border-t border-slate-50">
                    <td className="td">
                      <div className="flex items-center gap-2">
                        <Avatar name={customer?.name ?? "?"} size="sm" />
                        <span className="text-xs font-semibold text-slate-700">{customer?.name}</span>
                      </div>
                    </td>
                    <td className="td text-xs font-bold text-brand-700">{money(payment.amount)}</td>
                    <td className="td">
                      <Badge tone={payment.method === "نقدی" ? "brand" : payment.method === "چک" ? "amber" : "sky"}>{payment.method}</Badge>
                    </td>
                    {currentUser?.role !== "sales" ? <td className="td text-[11px] text-slate-500">{sales?.name ?? "—"}</td> : null}
                    <td className="td text-[11px] text-slate-400">{jDate(payment.createdAt)}</td>
                    <td className="td text-[11px] text-slate-500">{payment.note || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {payments.length === 0 ? <p className="py-8 text-center text-xs text-slate-400">پرداختی ثبت نشده است.</p> : null}
      </div>

      <PaymentForm open={paymentOpen} onClose={() => setPaymentOpen(false)} customerId={paymentCustomer} />
    </AppShell>
  );
}
