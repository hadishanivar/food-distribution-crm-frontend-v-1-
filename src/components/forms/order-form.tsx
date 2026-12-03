"use client";

import { useEffect, useMemo, useState } from "react";
import { useCrm } from "@/lib/store/crm-provider";
import { availableQty, customerDebt, visibleCustomers } from "@/lib/domain/selectors";
import { fa, methodOptions, money } from "@/lib/utils/format";
import type { Order, PaymentMethod } from "@/lib/domain/types";
import { Field, Modal, cn } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";

interface Props {
  open: boolean;
  onClose: () => void;
  customerId?: string | null;
  onCreated?: (order: Order) => void;
}

export function OrderForm({ open, onClose, customerId, onCreated }: Props) {
  const { state, currentUser, createOrder, notify } = useCrm();
  const customers = useMemo(() => visibleCustomers(state), [state]);
  const [selectedCustomer, setSelectedCustomer] = useState(customerId ?? customers[0]?.id ?? "");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("نقدی");
  const [reserve, setReserve] = useState(true);
  const [note, setNote] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!open) return;
    setSelectedCustomer(customerId ?? customers[0]?.id ?? "");
    setCart({});
    setSearch("");
    setMethod("نقدی");
    setReserve(true);
    setNote("");
    setDeliveryDate(new Date().toISOString().slice(0, 10));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, customerId]);

  const filtered = state.products.filter((product) => {
    const term = search.trim();
    if (!term) return true;
    return (
      product.name.includes(term) ||
      product.brand.includes(term) ||
      product.category.includes(term) ||
      product.sku.toLowerCase().includes(term.toLowerCase())
    );
  });

  const lines = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([productId, qty]) => {
      const product = state.products.find((p) => p.id === productId);
      return product ? { product, qty, price: product.price } : null;
    })
    .filter((line): line is { product: (typeof state.products)[number]; qty: number; price: number } => Boolean(line));

  const total = lines.reduce((sum, line) => sum + line.qty * line.price, 0);
  const totalUnits = lines.reduce((sum, line) => sum + line.qty, 0);
  const customer = state.customers.find((c) => c.id === selectedCustomer);
  const remainingCredit = customer ? customer.creditLimit - Math.max(0, customerDebt(state, customer.id)) : 0;
  const creditWarning = Boolean(customer) && total > remainingCredit;

  const adjust = (productId: string, delta: number, max: number) => {
    setCart((prev) => {
      const current = prev[productId] ?? 0;
      const next = Math.max(0, Math.min(max, current + delta));
      const copy = { ...prev };
      if (next === 0) delete copy[productId];
      else copy[productId] = next;
      return copy;
    });
  };

  const submit = () => {
    if (!customer) {
      notify("ابتدا مشتری را انتخاب کنید.", "error");
      return;
    }
    if (!lines.length) {
      notify("حداقل یک کالا به سفارش اضافه کنید.", "error");
      return;
    }
    const salesId = currentUser?.role === "sales" ? currentUser.userId : customer.ownerId;
    const result = createOrder({
      customerId: customer.id,
      salesId,
      items: lines.map((line) => ({ productId: line.product.id, qty: line.qty, price: line.price })),
      deliveryDate,
      method,
      note,
      reserve,
    });
    if (!result.ok || !result.order) {
      notify(result.error ?? "ثبت سفارش ناموفق بود.", "error");
      return;
    }
    notify(
      reserve
        ? `سفارش ${result.order.code} ثبت و ${fa(totalUnits)} واحد موجودی رزرو شد.`
        : `پیش‌نویس سفارش ${result.order.code} ذخیره شد.`,
    );
    onCreated?.(result.order);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ثبت سفارش جدید"
      subtitle="کالاها را انتخاب کنید؛ موجودی رزرو و فاکتور صادر می‌شود"
      width="max-w-4xl"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            <span className="font-bold text-ink">{money(total)}</span>
            <span className="mx-1.5 text-slate-300">|</span>
            {fa(totalUnits)} واحد در {fa(lines.length)} ردیف
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={onClose}>
              انصراف
            </button>
            <button type="button" className="btn-primary" onClick={submit}>
              <Icon name="cart" className="h-4 w-4" />
              {reserve ? "ثبت و رزرو موجودی" : "ذخیره پیش‌نویس"}
            </button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="مشتری">
          <select
            className="input"
            value={selectedCustomer}
            onChange={(e) => setSelectedCustomer(e.target.value)}
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.area}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="تاریخ تحویل">
            <input
              type="date"
              className="input text-xs"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              dir="ltr"
            />
          </Field>
          <Field label="شرایط پرداخت">
            <select className="input" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              {methodOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <div className="relative min-w-[180px] flex-1">
            <Icon name="search" className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pr-9"
              placeholder="جستجوی کالا، برند یا کد…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="badge bg-slate-100 text-slate-500">{fa(filtered.length)} کالا</span>
        </div>
        <div className="max-h-[300px] overflow-y-auto scroll-thin">
          {filtered.map((product) => {
            const available = availableQty(state, product);
            const qty = cart[product.id] ?? 0;
            return (
              <div
                key={product.id}
                className={cn(
                  "flex flex-wrap items-center gap-2 border-b border-slate-50 px-3 py-2.5 last:border-0",
                  qty > 0 && "bg-brand-25",
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-700">{product.name}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    {product.brand} • {product.unit} • موجودی آزاد {fa(available)}
                  </p>
                </div>
                <span className="text-[11px] font-bold text-slate-600">{money(product.price)}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjust(product.id, -1, available)}
                    className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-rose-200 hover:text-rose-500"
                    aria-label="کاهش"
                  >
                    −
                  </button>
                  <span className="w-9 rounded-lg bg-slate-100 py-1 text-center text-xs font-bold text-slate-700">
                    {qty ? fa(qty) : "۰"}
                  </span>
                  <button
                    type="button"
                    onClick={() => adjust(product.id, 1, available)}
                    disabled={qty >= available}
                    className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-40"
                    aria-label="افزایش"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-400">کالایی با این عنوان پیدا نشد.</p>
          ) : null}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {creditWarning ? (
          <div className="sm:col-span-2 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-5 text-amber-800">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              مبلغ این سفارش از اعتبار آزاد مشتری ({money(Math.max(0, remainingCredit))}) بیشتر است.
              برای ادامه، سقف اعتبار مشتری را افزایش دهید یا پرداخت دریافت کنید.
            </span>
          </div>
        ) : null}
        <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-slate-200 p-3">
          <input
            type="checkbox"
            checked={reserve}
            onChange={(e) => setReserve(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-brand-600"
          />
          <span>
            <span className="block text-xs font-bold text-slate-700">رزرو موجودی و صدور فاکتور</span>
            <span className="mt-0.5 block text-[10px] text-slate-400">
              با تایید، موجودی برای این سفارش قفل می‌شود و فاکتور قابل چاپ صادر می‌گردد.
            </span>
          </span>
        </label>
        <Field label="یادداشت سفارش">
          <input
            className="input"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="مثلاً تحویل قبل از ساعت ۱۲"
          />
        </Field>
      </div>

      {lines.length ? (
        <div className="mt-4 rounded-2xl bg-slate-50 p-3">
          <p className="mb-2 text-[11px] font-bold text-slate-600">اقلام انتخاب‌شده</p>
          <div className="space-y-1.5">
            {lines.map((line) => (
              <div key={line.product.id} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="truncate text-slate-600">
                  {line.product.name} × {fa(line.qty)}
                </span>
                <span className="shrink-0 font-semibold text-slate-700">{money(line.qty * line.price)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
