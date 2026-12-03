"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { MapView, type MapPin } from "@/components/map/leaflet-map";
import { CustomerForm } from "@/components/forms/customer-form";
import { OrderForm } from "@/components/forms/order-form";
import { Avatar, Badge, Progress, cn } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { useCrm } from "@/lib/store/crm-provider";
import { customerDebt, customerStats, visibleCustomers } from "@/lib/domain/selectors";
import { compactMoney, customerTypes, fa, mapsLink, money } from "@/lib/utils/format";
import type { Customer } from "@/lib/domain/types";

export default function MapPage() {
  const { state, currentUser } = useCrm();
  const customers = useMemo(() => visibleCustomers(state), [state]);
  const [term, setTerm] = useState("");
  const [owner, setOwner] = useState("all");
  const [type, setType] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(customers[0]?.id ?? null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [orderOpen, setOrderOpen] = useState(false);
  const [orderCustomer, setOrderCustomer] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      customers.filter((customer) => {
        if (owner !== "all" && customer.ownerId !== owner) return false;
        if (type !== "all" && customer.type !== type) return false;
        const search = term.trim();
        if (!search) return true;
        return customer.name.includes(search) || customer.area.includes(search) || customer.address.includes(search);
      }),
    [customers, owner, type, term],
  );

  const pins = useMemo<MapPin[]>(
    () =>
      filtered.map((customer) => ({
        id: customer.id,
        lat: customer.lat,
        lng: customer.lng,
        title: customer.name,
        subtitle: `${customer.area} • ${customer.type}`,
        color:
          currentUser?.role === "manager"
            ? state.salespeople.find((person) => person.id === customer.ownerId)?.color ?? "#147152"
            : "#147152",
      })),
    [filtered, currentUser?.role, state.salespeople],
  );

  const selected = state.customers.find((customer) => customer.id === selectedId) ?? filtered[0] ?? null;
  const selectedStats = selected ? customerStats(state, selected.id) : null;
  const selectedDebt = selected ? Math.max(0, customerDebt(state, selected.id)) : 0;
  const selectedOwner = state.salespeople.find((person) => person.id === selected?.ownerId);

  return (
    <AppShell
      actions={
        <div className="flex items-center gap-1.5">
          <Link href="/customers" className="btn-outline px-3 py-2 text-xs">
            <Icon name="users" className="h-4 w-4" />
            <span className="hidden sm:inline">فهرست مشتریان</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="btn-primary px-3 py-2 text-xs"
          >
            <Icon name="pin" className="h-4 w-4" />
            <span className="hidden sm:inline">ثبت مشتری با GPS</span>
          </button>
        </div>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Icon name="search" className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pr-9"
            placeholder="جستجوی مشتری روی نقشه…"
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
          <option value="all">همه انواع</option>
          {customerTypes.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <span className="badge bg-white text-slate-500 ring-1 ring-slate-200">
          <Icon name="pin" className="h-3 w-3 text-brand-600" />
          {fa(filtered.length)} موقعیت روی نقشه
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <div className="card overflow-hidden p-2">
            <MapView
              pins={pins}
              selectedId={selected?.id ?? null}
              onSelect={(id) => setSelectedId(id)}
              height={480}
              showLocate
              className="rounded-2xl"
            />
          </div>
          <div className="card-pad">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-700">راهنمای رنگ نقشه</p>
              <p className="text-[10px] text-slate-400">برای مشاهده جزئیات، روی نشانگرها کلیک کنید</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              {(currentUser?.role === "manager" ? state.salespeople : state.salespeople.slice(0, 1)).map((person) => (
                <span key={person.id} className="flex items-center gap-1.5 text-[11px] text-slate-600">
                  <span className="h-3 w-3 rounded-full" style={{ background: person.color }} />
                  فروشنده: {person.name}
                </span>
              ))}
              <span className="flex items-center gap-1.5 text-[11px] text-slate-600">
                <span className="h-3 w-3 rounded-full bg-amber-500" />
                مشتری انتخاب‌شده
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {selected && selectedStats ? (
            <div className="card-pad">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Avatar name={selected.name} size="lg" />
                  <div>
                    <p className="text-sm font-extrabold text-ink">{selected.name}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {selected.type} • {selected.code}
                    </p>
                    <Badge tone="brand" className="mt-1.5">
                      فروشنده: {selectedOwner?.name ?? "—"}
                    </Badge>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(selected);
                    setFormOpen(true);
                  }}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:text-brand-700"
                  title="ویرایش موقعیت"
                >
                  <Icon name="edit" className="h-3.5 w-3.5" />
                </button>
              </div>

              <p className="mt-3 rounded-xl bg-slate-50 p-2.5 text-[11px] leading-5 text-slate-600">
                {selected.address}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-slate-100 p-2.5">
                  <p className="text-[10px] text-slate-400">مانده حساب</p>
                  <p className="mt-1 text-xs font-extrabold text-slate-800">{money(selectedDebt)}</p>
                </div>
                <div className="rounded-xl border border-slate-100 p-2.5">
                  <p className="text-[10px] text-slate-400">سقف اعتبار</p>
                  <p className="mt-1 text-xs font-extrabold text-slate-800">{compactMoney(selected.creditLimit)}</p>
                </div>
                <div className="rounded-xl border border-slate-100 p-2.5">
                  <p className="text-[10px] text-slate-400">خرید کل</p>
                  <p className="mt-1 text-xs font-extrabold text-slate-800">{compactMoney(selectedStats.totalPurchase)}</p>
                </div>
                <div className="rounded-xl border border-slate-100 p-2.5">
                  <p className="text-[10px] text-slate-400">تعداد فاکتور</p>
                  <p className="mt-1 text-xs font-extrabold text-slate-800">{fa(selectedStats.count)} فاکتور</p>
                </div>
              </div>

              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-[10px] text-slate-400">
                  <span>مصرف سقف اعتبار</span>
                  <span>{fa(selectedStats.creditUsedPct)}٪</span>
                </div>
                <Progress
                  value={selectedStats.creditUsedPct}
                  tone={selectedStats.creditUsedPct > 90 ? "rose" : selectedStats.creditUsedPct > 70 ? "amber" : "brand"}
                  size="sm"
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <a
                  href={mapsLink(selected.lat, selected.lng)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-soft px-2 py-2 text-[11px]"
                >
                  <Icon name="navigate" className="h-3.5 w-3.5" />
                  مسیریابی
                </a>
                <a href={`tel:${selected.phone}`} className="btn-outline px-2 py-2 text-[11px]">
                  <Icon name="phone" className="h-3.5 w-3.5" />
                  تماس
                </a>
                <Link href={`/customers/${selected.id}`} className="btn-outline px-2 py-2 text-[11px]">
                  <Icon name="eye" className="h-3.5 w-3.5" />
                  پرونده
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setOrderCustomer(selected.id);
                    setOrderOpen(true);
                  }}
                  className="btn-primary px-2 py-2 text-[11px]"
                >
                  <Icon name="cart" className="h-3.5 w-3.5" />
                  سفارش
                </button>
              </div>
              <p className="mt-2.5 text-center font-mono text-[9px] text-slate-400" dir="ltr">
                {selected.lat.toFixed(5)}, {selected.lng.toFixed(5)}
              </p>
            </div>
          ) : null}

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="text-xs font-bold text-slate-700">مشتریان این محدوده</p>
              <span className="badge bg-slate-100 text-slate-500">{fa(filtered.length)}</span>
            </div>
            <div className="max-h-[360px] divide-y divide-slate-50 overflow-y-auto scroll-thin">
              {filtered.map((customer) => {
                const debt = Math.max(0, customerDebt(state, customer.id));
                return (
                  <button
                    key={customer.id}
                    type="button"
                    onClick={() => setSelectedId(customer.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 px-4 py-2.5 text-right transition hover:bg-brand-25",
                      selected?.id === customer.id && "bg-brand-25",
                    )}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        background: state.salespeople.find((person) => person.id === customer.ownerId)?.color ?? "#147152",
                      }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-bold text-slate-700">{customer.name}</span>
                      <span className="block truncate text-[10px] text-slate-400">
                        {customer.area} • {customer.type}
                      </span>
                    </span>
                    <span className="shrink-0 text-[10px] font-semibold text-slate-500">
                      {debt > 0 ? compactMoney(debt) : "تسویه"}
                    </span>
                  </button>
                );
              })}
              {filtered.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-slate-400">مشتری‌ای مطابق فیلتر پیدا نشد.</p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <CustomerForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        customer={editing}
        onSaved={(customer) => {
          setSelectedId(customer.id);
          setFormOpen(false);
        }}
      />
      <OrderForm
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        customerId={orderCustomer}
        onCreated={() => setOrderOpen(false)}
      />
    </AppShell>
  );
}
