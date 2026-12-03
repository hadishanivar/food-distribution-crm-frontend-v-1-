"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { AreaTrend, Donut } from "@/components/ui/charts";
import { Avatar, Badge, Progress, SectionHead, Stat, Tabs } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { useCrm } from "@/lib/store/crm-provider";
import {
  categoryShare,
  customerStats,
  dashboardKpis,
  orderTotal,
  salesRanking,
  salesSeries,
  topProducts,
  visibleCustomers,
} from "@/lib/domain/selectors";
import { compactMoney, fa, money } from "@/lib/utils/format";

export default function ReportsPage() {
  const { state, currentUser } = useCrm();
  const [range, setRange] = useState<7 | 14 | 30>(30);
  const kpis = useMemo(() => dashboardKpis(state), [state]);
  const series = useMemo(() => salesSeries(state, range), [state, range]);
  const products = useMemo(() => topProducts(state, 8), [state]);
  const share = useMemo(() => categoryShare(state), [state]);
  const ranking = useMemo(() => salesRanking(state), [state]);
  const customers = useMemo(() => visibleCustomers(state), [state]);
  const customerRows = useMemo(
    () =>
      customers
        .map((customer) => ({ customer, stats: customerStats(state, customer.id) }))
        .sort((a, b) => b.stats.totalPurchase - a.stats.totalPurchase)
        .slice(0, 8),
    [customers, state],
  );

  const totalProductsValue = products.reduce((sum, row) => sum + row.amount, 0);

  const exportReport = () => {
    const rows = [
      ["گزارش فروش کالا"],
      ["کالا", "برند", "گروه", "تعداد فروش", "مبلغ فروش (تومان)"],
      ...products.map((row) => [row.product.name, row.product.brand, row.product.category, String(row.qty), String(row.amount)]),
      [],
      ["گزارش مشتریان"],
      ["مشتری", "تعداد فاکتور", "تعداد واحد", "خرید کل (تومان)", "مانده حساب (تومان)"],
      ...customerRows.map((row) => [
        row.customer.name,
        String(row.stats.count),
        String(row.stats.units),
        String(row.stats.totalPurchase),
        String(Math.max(0, row.stats.debt)),
      ]),
    ];
    const csv = rows.map((row) => row.join(",")).join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "parmis-sales-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      actions={
        <button type="button" onClick={exportReport} className="btn-outline px-3 py-2 text-xs">
          <Icon name="download" className="h-4 w-4" />
          <span className="hidden sm:inline">خروجی گزارش</span>
        </button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="فروش ماه جاری" value={compactMoney(kpis.monthSales)} icon="chart" hint={`${fa(kpis.monthCount)} فاکتور`} />
        <Stat label="فروش تجمعی" value={compactMoney(kpis.deliveredValue + kpis.monthSales)} icon="invoice" tone="sky" hint={`${fa(kpis.deliveredCount)} فاکتور تحویل‌شده`} />
        <Stat label="تعداد مشتریان" value={`${fa(kpis.customers)} مشتری`} icon="users" tone="violet" hint={`${fa(kpis.activeCustomers)} فعال در ۳۰ روز`} />
        <Stat label="میانگین سبد" value={compactMoney(kpis.avgBasket)} icon="cart" tone="amber" hint={`${fa(kpis.units)} واحد فروش ماه`} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="card-pad xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <SectionHead title="روند فروش" subtitle="مبلغ فاکتورهای صادرشده در بازه انتخابی" icon="chart" />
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
          <AreaTrend points={series.map((point) => ({ label: point.label, value: point.value, count: point.count }))} height={220} showCounts />
        </div>

        <div className="card-pad">
          <SectionHead title="سهم گروه‌های کالایی" subtitle="بر اساس مبلغ فروش" icon="box" />
          <Donut data={share} centerLabel="کل فروش" centerValue={compactMoney(share.reduce((sum, item) => sum + item.value, 0))} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <div className="card">
          <div className="px-5 pt-5">
            <SectionHead title="پرفروش‌ترین کالاها" subtitle="تعداد و مبلغ فروش" icon="star" />
          </div>
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[520px]">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="th">کالا</th>
                  <th className="th">گروه</th>
                  <th className="th">تعداد</th>
                  <th className="th">مبلغ</th>
                  <th className="th">سهم</th>
                </tr>
              </thead>
              <tbody>
                {products.map((row) => (
                  <tr key={row.product.id} className="row-hover border-t border-slate-50">
                    <td className="td">
                      <p className="text-xs font-semibold text-slate-700">{row.product.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {row.product.brand} • {row.product.unit}
                      </p>
                    </td>
                    <td className="td">
                      <Badge tone="slate">{row.product.category}</Badge>
                    </td>
                    <td className="td text-xs font-bold">{fa(row.qty)}</td>
                    <td className="td text-xs font-bold">{compactMoney(row.amount)}</td>
                    <td className="td w-[110px]">
                      <Progress value={(row.amount / Math.max(1, totalProductsValue)) * 100} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card-pad">
          <SectionHead title="عملکرد فروشندگان" subtitle="تحقق هدف ماهانه و مطالبات تحت پوشش" icon="users" />
          <div className="space-y-3">
            {ranking.map((row, index) => (
              <div key={row.person.id} className="rounded-2xl border border-slate-100 p-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-6 w-6 place-items-center rounded-lg bg-slate-100 text-[10px] font-bold text-slate-500">
                    {fa(index + 1)}
                  </span>
                  <Avatar name={row.person.name} size="sm" color={row.person.color} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-700">{row.person.name}</p>
                    <p className="truncate text-[10px] text-slate-400">{row.person.region}</p>
                  </div>
                  <div className="text-left">
                    <p className="text-[11px] font-bold text-slate-700">{compactMoney(row.value)}</p>
                    <p className="text-[9px] text-slate-400">هدف {compactMoney(row.person.target)}</p>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Progress value={row.progress} size="sm" />
                  <span className="w-9 shrink-0 text-[10px] font-semibold text-slate-500">{fa(row.progress)}٪</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl bg-slate-50 p-3 text-[10px] leading-5 text-slate-500">
            {currentUser?.role === "manager"
              ? "برای مشاهده پرونده هر مشتری و ریز خرید کالاها، از فهرست مشتریان استفاده کنید."
              : "عملکرد شما بر اساس فاکتورهای ثبت‌شده و هدف ماهانه محاسبه شده است."}
          </div>
        </div>
      </div>

      <div className="card mt-4">
        <div className="flex items-center justify-between px-5 pt-5">
          <SectionHead title="تحلیل خرید مشتریان" subtitle="تعداد اقلام، مبلغ خرید و تنوع گروه کالایی" icon="users" />
          <Link href="/customers" className="mb-4 text-[11px] font-semibold text-brand-700">
            همه مشتریان ←
          </Link>
        </div>
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full min-w-[760px]">
            <thead className="bg-slate-50/80">
              <tr>
                <th className="th">مشتری</th>
                <th className="th">فاکتور</th>
                <th className="th">واحد کالا</th>
                <th className="th">تنوع گروه</th>
                <th className="th">خرید کل</th>
                <th className="th">مانده حساب</th>
                <th className="th">پرفروش‌ترین کالا</th>
              </tr>
            </thead>
            <tbody>
              {customerRows.map((row) => (
                <tr key={row.customer.id} className="row-hover border-t border-slate-50">
                  <td className="td">
                    <div className="flex items-center gap-2">
                      <Avatar name={row.customer.name} size="sm" />
                      <div className="min-w-0">
                        <Link href={`/customers/${row.customer.id}`} className="block truncate text-xs font-semibold text-slate-700 hover:text-brand-700">
                          {row.customer.name}
                        </Link>
                        <p className="text-[10px] text-slate-400">
                          {row.customer.type} • {row.customer.area}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="td text-xs font-semibold">{fa(row.stats.count)}</td>
                  <td className="td text-xs">{fa(row.stats.units)}</td>
                  <td className="td text-xs">{fa(row.stats.categories)} گروه</td>
                  <td className="td text-xs font-bold">{compactMoney(row.stats.totalPurchase)}</td>
                  <td className="td">
                    <span className={row.stats.debt > 0 ? "text-xs font-bold text-amber-700" : "text-xs font-bold text-brand-600"}>
                      {row.stats.debt > 0 ? money(row.stats.debt) : "تسویه"}
                    </span>
                  </td>
                  <td className="td max-w-[190px]">
                    <p className="truncate text-[11px] text-slate-600">{row.stats.breakdown[0]?.product.name ?? "—"}</p>
                    <p className="text-[9px] text-slate-400">
                      {row.stats.breakdown[0] ? `${fa(row.stats.breakdown[0].qty)} ${row.stats.breakdown[0].product.unit}` : ""}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {[
          { title: "بیشترین گردش کالا", value: products[0]?.product.name ?? "—", hint: products[0] ? `${fa(products[0].qty)} واحد فروش` : "" },
          { title: "بزرگ‌ترین مشتری", value: customerRows[0]?.customer.name ?? "—", hint: customerRows[0] ? compactMoney(customerRows[0].stats.totalPurchase) : "" },
          { title: "بهترین فروشنده", value: ranking[0]?.person.name ?? "—", hint: ranking[0] ? `${fa(ranking[0].progress)}٪ هدف` : "" },
        ].map((card) => (
          <div key={card.title} className="card-pad">
            <p className="text-[10px] text-slate-400">{card.title}</p>
            <p className="mt-1.5 text-sm font-extrabold text-ink">{card.value}</p>
            <p className="mt-1 text-[11px] text-slate-500">{card.hint}</p>
            <p className="mt-2 text-[10px] text-slate-400">
              میانگین فاکتور شرکت: {compactMoney(kpis.avgBasket)}
            </p>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
