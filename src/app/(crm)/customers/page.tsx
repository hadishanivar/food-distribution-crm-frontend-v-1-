"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { CustomerForm } from "@/components/forms/customer-form";
import { PaymentForm } from "@/components/forms/payment-form";
import { Avatar, Badge, EmptyState, Progress, Stat, cn } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { useCrm } from "@/lib/store/crm-provider";
import { customerDebt, customerStats, visibleCustomers } from "@/lib/domain/selectors";
import { compactMoney, customerTypes, fa, jDate, money } from "@/lib/utils/format";
import type { Customer } from "@/lib/domain/types";

export default function CustomersPage() {
  const { state, currentUser } = useCrm();
  const [term, setTerm] = useState("");
  const [owner, setOwner] = useState("all");
  const [type, setType] = useState("all");
  const [sort, setSort] = useState<"debt" | "recent" | "name">("debt");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const customers = useMemo(() => {
    let rows = visibleCustomers(state);
    if (owner !== "all") rows = rows.filter((customer) => customer.ownerId === owner);
    if (type !== "all") rows = rows.filter((customer) => customer.type === type);
    const search = term.trim();
    if (search) {
      rows = rows.filter(
        (customer) =>
          customer.name.includes(search) ||
          customer.area.includes(search) ||
          customer.phone.includes(search) ||
          customer.code.includes(search) ||
          customer.contact.includes(search),
      );
    }
    return rows.slice().sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name, "fa");
      if (sort === "recent") return b.createdAt.localeCompare(a.createdAt);
      return customerDebt(state, b.id) - customerDebt(state, a.id);
    });
  }, [state, owner, type, term, sort]);

  const allVisible = visibleCustomers(state);
  const totalDebt = allVisible.reduce((sum, customer) => sum + Math.max(0, customerDebt(state, customer.id)), 0);
  const overLimit = allVisible.filter(
    (customer) => customer.creditLimit > 0 && Math.max(0, customerDebt(state, customer.id)) >= customer.creditLimit * 0.85,
  ).length;
  const withLocation = allVisible.filter((customer) => customer.lat && customer.lng).length;

  const exportCsv = () => {
    const rows = [
      ["کد", "نام", "نوع", "منطقه", "تلفن", "آدرس", "فروشنده", "مانده حساب", "سقف اعتبار"],
      ...customers.map((customer) => [
        customer.code,
        customer.name,
        customer.type,
        customer.area,
        customer.phone,
        customer.address.replace(/,/g, " "),
        state.salespeople.find((person) => person.id === customer.ownerId)?.name ?? "",
        String(Math.max(0, customerDebt(state, customer.id))),
        String(customer.creditLimit),
      ]),
    ];
    const csv = rows.map((row) => row.join(",")).join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "parmis-customers.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      actions={
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={exportCsv} className="btn-outline px-3 py-2 text-xs">
            <Icon name="download" className="h-4 w-4" />
            <span className="hidden sm:inline">خروجی CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="btn-primary px-3 py-2 text-xs"
          >
            <Icon name="plus" className="h-4 w-4" />
            <span className="hidden sm:inline">مشتری جدید</span>
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="کل مشتریان" value={`${fa(allVisible.length)} مشتری`} icon="users" hint="پرونده فعال" />
        <Stat label="مانده مطالبات" value={compactMoney(totalDebt)} icon="wallet" tone="amber" hint="حساب‌های باز" />
        <Stat label="نزدیک سقف اعتبار" value={`${fa(overLimit)} مشتری`} icon="alert" tone="rose" hint="بیش از ۸۵٪ اعتبار" />
        <Stat label="موقعیت ثبت‌شده" value={`${fa(withLocation)} مورد`} icon="pin" tone="sky" hint="آماده مسیریابی" />
      </div>

      <div className="card-pad mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Icon name="search" className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pr-9"
              placeholder="جستجوی نام، منطقه، تلفن یا کد مشتری…"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </div>
          {currentUser?.role !== "sales" ? (
            <select className="input w-auto min-w-[150px]" value={owner} onChange={(e) => setOwner(e.target.value)}>
              <option value="all">همه فروشندگان</option>
              {state.salespeople.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          ) : null}
          <select className="input w-auto min-w-[140px]" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">همه انواع مشتری</option>
            {customerTypes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select className="input w-auto min-w-[140px]" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="debt">بیشترین بدهی</option>
            <option value="recent">جدیدترین</option>
            <option value="name">نام (الفبا)</option>
          </select>
        </div>

        <div className="mt-4 hidden overflow-x-auto scroll-thin md:block">
          <table className="w-full min-w-[820px]">
            <thead className="bg-slate-50/80">
              <tr>
                <th className="th">مشتری</th>
                <th className="th">منطقه / آدرس</th>
                {currentUser?.role !== "sales" ? <th className="th">فروشنده</th> : null}
                <th className="th">تماس</th>
                <th className="th">مانده حساب</th>
                <th className="th">اعتبار</th>
                <th className="th">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => {
                const debt = Math.max(0, customerDebt(state, customer.id));
                const usage = customer.creditLimit ? Math.min(100, Math.round((debt / customer.creditLimit) * 100)) : 0;
                const ownerPerson = state.salespeople.find((person) => person.id === customer.ownerId);
                return (
                  <tr key={customer.id} className="row-hover border-t border-slate-50">
                    <td className="td">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={customer.name} />
                        <div className="min-w-0">
                          <Link href={`/customers/${customer.id}`} className="block truncate text-xs font-bold text-slate-800 hover:text-brand-700">
                            {customer.name}
                          </Link>
                          <p className="text-[10px] text-slate-400">
                            {customer.code} • {customer.type}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="td max-w-[240px]">
                      <p className="text-xs font-semibold text-slate-600">{customer.area}</p>
                      <p className="truncate text-[10px] text-slate-400">{customer.address}</p>
                    </td>
                    {currentUser?.role !== "sales" ? (
                      <td className="td">
                        <div className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full" style={{ background: ownerPerson?.color ?? "#94a3b8" }} />
                          <span className="text-[11px] text-slate-600">{ownerPerson?.name ?? "—"}</span>
                        </div>
                      </td>
                    ) : null}
                    <td className="td" dir="ltr">
                      <span className="text-[11px] text-slate-600">{customer.phone}</span>
                    </td>
                    <td className="td">
                      <span className={cn("text-xs font-bold", debt > 0 ? "text-slate-800" : "text-brand-600")}>
                        {debt > 0 ? money(debt) : "تسویه"}
                      </span>
                    </td>
                    <td className="td w-[130px]">
                      <div className="mb-1 flex items-center justify-between text-[10px] text-slate-400">
                        <span>{fa(usage)}٪</span>
                        <span>{compactMoney(customer.creditLimit)}</span>
                      </div>
                      <Progress value={usage} size="sm" tone={usage > 90 ? "rose" : usage > 70 ? "amber" : "brand"} />
                    </td>
                    <td className="td">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/customers/${customer.id}`}
                          className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-brand-300 hover:text-brand-700"
                          title="پرونده مشتری"
                        >
                          <Icon name="eye" className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(customer);
                            setFormOpen(true);
                          }}
                          className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-sky-300 hover:text-sky-600"
                          title="ویرایش"
                        >
                          <Icon name="edit" className="h-3.5 w-3.5" />
                        </button>
                        <Link
                          href={`/map?customer=${customer.id}`}
                          className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-amber-300 hover:text-amber-600"
                          title="نقشه"
                        >
                          <Icon name="pin" className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 grid gap-3 md:hidden">
          {customers.map((customer) => {
            const debt = Math.max(0, customerDebt(state, customer.id));
            const usage = customer.creditLimit ? Math.min(100, Math.round((debt / customer.creditLimit) * 100)) : 0;
            return (
              <Link
                key={customer.id}
                href={`/customers/${customer.id}`}
                className="rounded-2xl border border-slate-100 p-3.5 transition hover:border-brand-200"
              >
                <div className="flex items-start gap-2.5">
                  <Avatar name={customer.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-800">{customer.name}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {customer.type} • {customer.area} • {customer.code}
                    </p>
                  </div>
                  <Badge tone={debt > 0 ? "amber" : "brand"}>{debt > 0 ? compactMoney(debt) : "تسویه"}</Badge>
                </div>
                <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400">
                  <span dir="ltr">{customer.phone}</span>
                  <span>{fa(usage)}٪ اعتبار مصرف‌شده</span>
                </div>
                <div className="mt-1.5">
                  <Progress value={usage} size="sm" tone={usage > 90 ? "rose" : usage > 70 ? "amber" : "brand"} />
                </div>
              </Link>
            );
          })}
        </div>

        {customers.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon="users"
              title="مشتری‌ای با این شرایط یافت نشد"
              description="فیلترها را تغییر دهید یا مشتری جدیدی ثبت کنید."
              action={
                <button
                  type="button"
                  className="btn-primary text-xs"
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <Icon name="plus" className="h-4 w-4" />
                  ثبت مشتری
                </button>
              }
            />
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
          <span>{fa(customers.length)} مشتری نمایش داده می‌شود</span>
          <button type="button" onClick={() => setPaymentOpen(true)} className="font-semibold text-brand-700">
            <Icon name="wallet" className="ml-1 inline h-3.5 w-3.5" />
            ثبت دریافت وجه
          </button>
        </div>
      </div>

      <CustomerForm open={formOpen} onClose={() => setFormOpen(false)} customer={editing} />
      <PaymentForm open={paymentOpen} onClose={() => setPaymentOpen(false)} />
    </AppShell>
  );
}
