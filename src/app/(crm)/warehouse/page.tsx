"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { BarList } from "@/components/ui/charts";
import { Badge, EmptyState, Field, Modal, Progress, SectionHead, Stat, Tabs, cn } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { useCrm } from "@/lib/store/crm-provider";
import { availableQty, expiringProducts, inventoryValue, lowStockProducts, orderTotal, orderUnits, reservedQty } from "@/lib/domain/selectors";
import { compactMoney, expiryTone, fa, jDate, money, parseNumber } from "@/lib/utils/format";
import type { Product } from "@/lib/domain/types";

type TabKey = "stock" | "alerts" | "loading";

const emptyProduct = (): Product => ({
  id: "",
  sku: "",
  name: "",
  brand: "",
  category: "خواربار",
  unit: "کارتن",
  price: 0,
  cost: 0,
  stock: 0,
  minStock: 10,
  expiry: null,
  batch: "",
  supplier: "",
});

export default function WarehousePage() {
  const { state, adjustStock, saveProduct, setOrderStatus, notify } = useCrm();
  const [tab, setTab] = useState<TabKey>("stock");
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("all");
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustMode, setAdjustMode] = useState<"in" | "out">("in");
  const [adjustQty, setAdjustQty] = useState(0);
  const [productDraft, setProductDraft] = useState<Product | null>(null);

  const lowStock = useMemo(() => lowStockProducts(state), [state]);
  const expiring = useMemo(() => expiringProducts(state, 35), [state]);
  const pending = state.orders.filter((order) => order.status === "confirmed");
  const transit = state.orders.filter((order) => order.status === "loaded" || order.status === "delivering");
  const categories = useMemo(() => [...new Set(state.products.map((product) => product.category))], [state.products]);
  const inventoryTotal = useMemo(() => inventoryValue(state), [state]);
  const reservedValue = useMemo(
    () => state.products.reduce((sum, product) => sum + reservedQty(state, product.id) * product.cost, 0),
    [state],
  );

  const filtered = state.products.filter((product) => {
    if (category !== "all" && product.category !== category) return false;
    const search = term.trim();
    if (!search) return true;
    return product.name.includes(search) || product.brand.includes(search) || product.sku.includes(search);
  });

  const openAdjust = (product: Product, mode: "in" | "out") => {
    setAdjustTarget(product);
    setAdjustMode(mode);
    setAdjustQty(0);
  };

  const submitAdjust = () => {
    if (!adjustTarget || adjustQty <= 0) {
      notify("تعداد معتبر وارد کنید.", "error");
      return;
    }
    adjustStock(adjustTarget.id, adjustMode === "in" ? adjustQty : -adjustQty);
    notify(
      `${fa(adjustQty)} ${adjustTarget.unit} ${adjustMode === "in" ? "به موجودی اضافه" : "از موجودی کسر"} شد.`,
      adjustMode === "in" ? "success" : "info",
    );
    setAdjustTarget(null);
    setAdjustQty(0);
  };

  const submitProduct = () => {
    if (!productDraft) return;
    if (!productDraft.name.trim() || !productDraft.brand.trim()) {
      notify("نام و برند کالا الزامی است.", "error");
      return;
    }
    saveProduct({
      ...productDraft,
      sku: productDraft.sku || `SKU-${Math.floor(Math.random() * 9000 + 1000)}`,
      price: Number(productDraft.price) || 0,
      cost: Number(productDraft.cost) || 0,
      stock: Number(productDraft.stock) || 0,
      minStock: Number(productDraft.minStock) || 0,
      expiry: productDraft.expiry || null,
    });
    notify(
      productDraft.id ? `کالای «${productDraft.name}» به‌روزرسانی شد.` : `کالای «${productDraft.name}» به انبار اضافه شد.`,
    );
    setProductDraft(null);
  };

  return (
    <AppShell
      actions={
        <button type="button" onClick={() => setProductDraft(emptyProduct())} className="btn-primary px-3 py-2 text-xs">
          <Icon name="plus" className="h-4 w-4" />
          <span className="hidden sm:inline">کالای جدید</span>
        </button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="ارزش موجودی انبار" value={compactMoney(inventoryTotal)} icon="box" hint={`${fa(state.products.length)} کد کالا`} />
        <Stat label="ارزش رزرو‌شده" value={compactMoney(reservedValue)} icon="clock" tone="sky" hint={`${fa(pending.length)} سفارش در انتظار بارگیری`} />
        <Stat label="اقلام زیر حد بحرانی" value={`${fa(lowStock.length)} کالا`} icon="alert" tone="rose" hint="نیاز به سفارش خرید" />
        <Stat label="نزدیک تاریخ مصرف" value={`${fa(expiring.length)} کالا`} icon="calendar" tone="amber" hint="تا ۳۵ روز آینده" />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          items={[
            { key: "stock", label: "موجودی انبار", count: state.products.length },
            { key: "alerts", label: "هشدارها", count: lowStock.length + expiring.length },
            { key: "loading", label: "آماده‌سازی سفارش", count: pending.length },
          ]}
          value={tab}
          onChange={(key) => setTab(key as TabKey)}
        />
        {tab === "stock" ? (
          <div className="flex flex-1 flex-wrap items-center gap-2 sm:flex-none">
            <div className="relative min-w-[180px] flex-1">
              <Icon name="search" className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className="input pr-9" placeholder="جستجوی کالا یا کد…" value={term} onChange={(e) => setTerm(e.target.value)} />
            </div>
            <select className="input w-auto" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">همه گروه‌ها</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {tab === "stock" ? (
        <div className="card mt-3 overflow-hidden">
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[940px]">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="th">کالا</th>
                  <th className="th">گروه</th>
                  <th className="th">موجودی</th>
                  <th className="th">رزرو</th>
                  <th className="th">قابل فروش</th>
                  <th className="th">حداقل</th>
                  <th className="th">انقضا</th>
                  <th className="th">ارزش ریالی</th>
                  <th className="th">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => {
                  const reserved = reservedQty(state, product.id);
                  const available = availableQty(state, product);
                  const tone = expiryTone(product.expiry);
                  const isLow = product.stock <= product.minStock;
                  return (
                    <tr key={product.id} className="row-hover border-t border-slate-50">
                      <td className="td">
                        <p className="text-xs font-semibold text-slate-700">{product.name}</p>
                        <p className="text-[10px] text-slate-400">
                          {product.brand} • {product.sku} • {product.supplier}
                        </p>
                      </td>
                      <td className="td">
                        <Badge tone="slate">{product.category}</Badge>
                      </td>
                      <td className="td">
                        <span className={cn("text-xs font-bold", isLow ? "text-rose-600" : "text-slate-700")}>
                          {fa(product.stock)}
                        </span>
                        <span className="mr-1 text-[10px] text-slate-400">{product.unit}</span>
                      </td>
                      <td className="td text-[11px] text-slate-500">{fa(reserved)}</td>
                      <td className="td">
                        <span className="text-xs font-semibold text-brand-700">{fa(available)}</span>
                      </td>
                      <td className="td text-[11px] text-slate-500">{fa(product.minStock)}</td>
                      <td className="td">
                        <Badge tone={tone.tone === "danger" ? "rose" : tone.tone === "warning" ? "amber" : "brand"}>
                          {tone.days === null ? "—" : fa(Math.max(0, tone.days)) + " روز"}
                        </Badge>
                        <p className="mt-0.5 text-[9px] text-slate-400">{tone.label}</p>
                      </td>
                      <td className="td text-xs font-bold">{compactMoney(product.stock * product.cost)}</td>
                      <td className="td">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openAdjust(product, "in")}
                            className="grid h-8 w-8 place-items-center rounded-lg border border-brand-200 bg-brand-25 text-brand-700 transition hover:bg-brand-50"
                            title="افزایش موجودی"
                          >
                            <Icon name="plus" className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openAdjust(product, "out")}
                            className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-rose-200 hover:text-rose-500"
                            title="کاهش موجودی"
                          >
                            <Icon name="trash" className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setProductDraft(product)}
                            className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-sky-300 hover:text-sky-600"
                            title="ویرایش کالا"
                          >
                            <Icon name="edit" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 ? <p className="py-8 text-center text-xs text-slate-400">کالایی یافت نشد.</p> : null}
        </div>
      ) : null}

      {tab === "alerts" ? (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="card-pad">
            <SectionHead title="کمبود موجودی" subtitle="کالاهایی که به حد سفارش رسیده‌اند" icon="alert" />
            <div className="space-y-2">
              {lowStock.map((product) => {
                const ratio = Math.min(100, Math.round((product.stock / Math.max(1, product.minStock)) * 100));
                return (
                  <div key={product.id} className="rounded-2xl border border-rose-100 bg-rose-50/40 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-700">{product.name}</p>
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          موجودی {fa(product.stock)} {product.unit} • حداقل {fa(product.minStock)}
                        </p>
                      </div>
                      <button type="button" onClick={() => openAdjust(product, "in")} className="btn-soft shrink-0 px-2 py-1 text-[10px]">
                        <Icon name="plus" className="h-3 w-3" />
                        شارژ
                      </button>
                    </div>
                    <div className="mt-2">
                      <Progress value={ratio} tone="rose" size="sm" />
                    </div>
                    <p className="mt-1 text-[9px] text-rose-600">
                      پیشنهاد سفارش: {fa(Math.max(product.minStock * 2 - product.stock, product.minStock))} {product.unit}
                    </p>
                  </div>
                );
              })}
              {lowStock.length === 0 ? <EmptyState icon="check" title="موجودی همه کالاها مطلوب است" /> : null}
            </div>
          </div>

          <div className="card-pad">
            <SectionHead title="کنترل تاریخ مصرف" subtitle="کالاهای نزدیک انقضا یا منقضی‌شده" icon="calendar" />
            <div className="space-y-2">
              {expiring.map((row) => {
                const tone = expiryTone(row.product.expiry);
                return (
                  <div
                    key={row.product.id}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-2xl border p-3",
                      row.days < 0 ? "border-rose-200 bg-rose-50/60" : row.days <= 14 ? "border-amber-200 bg-amber-50/50" : "border-slate-100",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-700">{row.product.name}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {tone.label} • موجودی {fa(row.product.stock)} {row.product.unit} • {row.product.batch}
                      </p>
                    </div>
                    <Badge tone={row.days < 0 ? "rose" : row.days <= 14 ? "amber" : "brand"}>
                      {row.days < 0 ? `${fa(Math.abs(row.days))} روز گذشته` : `${fa(row.days)} روز`}
                    </Badge>
                  </div>
                );
              })}
              {expiring.length === 0 ? <EmptyState icon="check" title="کالای نزدیک انقضا وجود ندارد" /> : null}
            </div>
            <div className="mt-4 rounded-2xl bg-slate-50 p-3">
              <p className="mb-2 text-[11px] font-bold text-slate-600">ارزش موجودی به تفکیک گروه</p>
              <BarList
                rows={categories.map((item) => ({
                  label: item,
                  value: state.products.filter((product) => product.category === item).reduce((sum, product) => sum + product.stock * product.cost, 0),
                }))}
                valueLabel={(value) => compactMoney(value)}
              />
            </div>
          </div>
        </div>
      ) : null}

      {tab === "loading" ? (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <SectionHead title="سفارش‌های آماده بارگیری" subtitle="پس از تجمیع کالاها، بارگیری را تأیید کنید" icon="box" />
            {pending.map((order) => {
              const customer = state.customers.find((row) => row.id === order.customerId);
              const driver = state.drivers.find((row) => row.id === order.driverId);
              return (
                <div key={order.id} className="card-pad">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11px] font-bold text-brand-700">{order.code}</p>
                      <p className="mt-0.5 text-sm font-bold text-slate-800">{customer?.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {customer?.area} • {jDate(order.deliveryDate)} • راننده: {driver?.name ?? "تخصیص نشده"}
                      </p>
                    </div>
                    <Badge tone="sky">{fa(orderUnits(order))} واحد</Badge>
                  </div>
                  <div className="mt-2.5 space-y-1 rounded-xl bg-slate-50 p-2.5">
                    {order.items.map((item) => {
                      const product = state.products.find((row) => row.id === item.productId);
                      return (
                        <div key={item.productId} className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="truncate text-slate-600">{product?.name}</span>
                          <span className="shrink-0 font-bold text-slate-700">
                            {fa(item.qty)} {product?.unit}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-600">{money(orderTotal(order))}</span>
                    <div className="flex gap-1.5">
                      <Link href={`/invoice/${order.id}`} className="btn-outline px-2.5 py-1.5 text-[10px]">
                        فاکتور
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setOrderStatus(order.id, "loaded");
                          notify(`بارگیری فاکتور ${order.code} تأیید شد.`);
                        }}
                        className="btn-primary px-2.5 py-1.5 text-[10px]"
                      >
                        <Icon name="check" className="h-3 w-3" />
                        تأیید بارگیری
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {pending.length === 0 ? (
              <EmptyState icon="check" title="سفارشی در انتظار بارگیری نیست" description="فاکتورهای تاییدشده اینجا نمایش داده می‌شوند." />
            ) : null}
          </div>

          <div className="space-y-3">
            <SectionHead title="بارهای در مسیر" subtitle="سفارش‌های بارگیری‌شده و در حال ارسال" icon="truck" />
            {transit.map((order) => {
              const customer = state.customers.find((row) => row.id === order.customerId);
              const driver = state.drivers.find((row) => row.id === order.driverId);
              return (
                <div key={order.id} className="card-pad">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-700">{customer?.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {order.code} • {driver?.name ?? "بدون راننده"}
                      </p>
                    </div>
                    <Badge tone={order.status === "delivering" ? "amber" : "sky"}>{order.status === "delivering" ? "در مسیر" : "بارگیری"}</Badge>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                    <span>{fa(orderUnits(order))} واحد • {money(orderTotal(order))}</span>
                    {order.status === "loaded" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setOrderStatus(order.id, "delivering");
                          notify(`مسیر فاکتور ${order.code} آغاز شد.`);
                        }}
                        className="font-semibold text-brand-700"
                      >
                        شروع مسیر ←
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
            {transit.length === 0 ? <EmptyState icon="truck" title="باری در مسیر نیست" /> : null}
          </div>
        </div>
      ) : null}

      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={adjustMode === "in" ? "افزایش موجودی" : "کاهش موجودی"}
        subtitle={adjustTarget?.name}
        width="max-w-md"
        footer={
          <>
            <button type="button" className="btn-ghost" onClick={() => setAdjustTarget(null)}>
              انصراف
            </button>
            <button type="button" className="btn-primary" onClick={submitAdjust}>
              <Icon name="check" className="h-4 w-4" />
              ثبت تغییر موجودی
            </button>
          </>
        }
      >
        {adjustTarget ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 text-xs">
              <span className="text-slate-500">موجودی فعلی</span>
              <span className="font-bold text-slate-800">
                {fa(adjustTarget.stock)} {adjustTarget.unit}
              </span>
            </div>
            <Field label="تعداد" hint={`واحد شمارش: ${adjustTarget.unit}`}>
              <input
                className="input text-lg font-bold"
                value={adjustQty || ""}
                onChange={(e) => setAdjustQty(parseNumber(e.target.value))}
                inputMode="numeric"
                dir="ltr"
                placeholder="0"
              />
            </Field>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAdjustMode("in");
                  setAdjustQty(0);
                }}
                className={cn("flex-1 rounded-xl border px-3 py-2 text-xs font-semibold", adjustMode === "in" ? "border-brand-400 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-500")}
              >
                رسید ورودی
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdjustMode("out");
                  setAdjustQty(0);
                }}
                className={cn("flex-1 rounded-xl border px-3 py-2 text-xs font-semibold", adjustMode === "out" ? "border-rose-300 bg-rose-50 text-rose-600" : "border-slate-200 text-slate-500")}
              >
                خروج / ضایعات
              </button>
            </div>
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-[10px] leading-5 text-amber-700">
              موجودی جدید پس از ثبت: {fa(Math.max(0, adjustTarget.stock + (adjustMode === "in" ? adjustQty : -adjustQty)))} {adjustTarget.unit}
            </p>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(productDraft)}
        onClose={() => setProductDraft(null)}
        title={productDraft?.id ? "ویرایش کالا" : "افزودن کالای جدید"}
        subtitle="مشخصات کالا، قیمت و موجودی اولیه"
        width="max-w-2xl"
        footer={
          <>
            <button type="button" className="btn-ghost" onClick={() => setProductDraft(null)}>
              انصراف
            </button>
            <button type="button" className="btn-primary" onClick={submitProduct}>
              <Icon name="check" className="h-4 w-4" />
              ذخیره کالا
            </button>
          </>
        }
      >
        {productDraft ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="نام کالا *" className="sm:col-span-2">
              <input className="input" value={productDraft.name} onChange={(e) => setProductDraft({ ...productDraft, name: e.target.value })} />
            </Field>
            <Field label="برند *">
              <input className="input" value={productDraft.brand} onChange={(e) => setProductDraft({ ...productDraft, brand: e.target.value })} />
            </Field>
            <Field label="گروه کالا">
              <input className="input" value={productDraft.category} onChange={(e) => setProductDraft({ ...productDraft, category: e.target.value })} />
            </Field>
            <Field label="واحد شمارش">
              <select className="input" value={productDraft.unit} onChange={(e) => setProductDraft({ ...productDraft, unit: e.target.value })}>
                {["کارتن", "کیسه", "بسته", "گالن", "شرینک"].map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="کد کالا (SKU)">
              <input className="input" dir="ltr" value={productDraft.sku} onChange={(e) => setProductDraft({ ...productDraft, sku: e.target.value })} />
            </Field>
            <Field label="قیمت فروش (تومان)">
              <input
                className="input"
                value={productDraft.price || ""}
                onChange={(e) => setProductDraft({ ...productDraft, price: parseNumber(e.target.value) })}
                inputMode="numeric"
                dir="ltr"
              />
            </Field>
            <Field label="قیمت خرید (تومان)">
              <input
                className="input"
                value={productDraft.cost || ""}
                onChange={(e) => setProductDraft({ ...productDraft, cost: parseNumber(e.target.value) })}
                inputMode="numeric"
                dir="ltr"
              />
            </Field>
            <Field label="موجودی فعلی">
              <input
                className="input"
                value={productDraft.stock || ""}
                onChange={(e) => setProductDraft({ ...productDraft, stock: parseNumber(e.target.value) })}
                inputMode="numeric"
                dir="ltr"
              />
            </Field>
            <Field label="حداقل موجودی">
              <input
                className="input"
                value={productDraft.minStock || ""}
                onChange={(e) => setProductDraft({ ...productDraft, minStock: parseNumber(e.target.value) })}
                inputMode="numeric"
                dir="ltr"
              />
            </Field>
            <Field label="تاریخ انقضا">
              <input
                type="date"
                className="input text-xs"
                dir="ltr"
                value={productDraft.expiry ?? ""}
                onChange={(e) => setProductDraft({ ...productDraft, expiry: e.target.value || null })}
              />
            </Field>
            <Field label="شماره بچ">
              <input className="input" dir="ltr" value={productDraft.batch} onChange={(e) => setProductDraft({ ...productDraft, batch: e.target.value })} />
            </Field>
            <Field label="تامین‌کننده" className="sm:col-span-2">
              <input className="input" value={productDraft.supplier} onChange={(e) => setProductDraft({ ...productDraft, supplier: e.target.value })} />
            </Field>
          </div>
        ) : null}
      </Modal>
    </AppShell>
  );
}
