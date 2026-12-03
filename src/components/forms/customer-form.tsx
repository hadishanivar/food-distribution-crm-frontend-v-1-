"use client";

import { useEffect, useMemo, useState } from "react";
import { useCrm } from "@/lib/store/crm-provider";
import { customerTypes, fa, parseNumber } from "@/lib/utils/format";
import { deviceLocation, reverseGeocode } from "@/lib/utils/geo";
import type { Customer, CustomerInput, CustomerType } from "@/lib/domain/types";
import { Field, Modal, cn } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";
import { MapView, type MapPin } from "@/components/map/leaflet-map";

interface Props {
  open: boolean;
  onClose: () => void;
  customer?: Customer | null;
  onSaved?: (customer: Customer) => void;
}

export function CustomerForm({ open, onClose, customer, onSaved }: Props) {
  const { state, currentUser, addCustomer, updateCustomer, notify } = useCrm();
  const ownerDefault = currentUser?.role === "sales" ? currentUser.userId : state.salespeople[0]?.id ?? "s1";

  const initial = useMemo<CustomerInput>(
    () => ({
      name: "",
      ownerId: ownerDefault,
      contact: "",
      phone: "",
      address: "",
      area: "",
      lat: 35.7448,
      lng: 51.4215,
      creditLimit: 50_000_000,
      type: "سوپرمارکت",
      notes: "",
    }),
    [ownerDefault],
  );

  const [form, setForm] = useState<CustomerInput>(initial);
  const [hasLocation, setHasLocation] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (customer) {
      const { id: _id, code: _code, createdAt: _createdAt, ...rest } = customer;
      setForm(rest);
      setHasLocation(true);
    } else {
      setForm(initial);
      setHasLocation(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, customer]);

  const set = <K extends keyof CustomerInput>(key: K, value: CustomerInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const nearbyPins = useMemo<MapPin[]>(
    () =>
      state.customers
        .filter((c) => c.id !== customer?.id)
        .map((c) => ({
          id: c.id,
          lat: c.lat,
          lng: c.lng,
          title: c.name,
          subtitle: c.area,
          color: "#94a3b8",
          badge: "•",
        })),
    [state.customers, customer?.id],
  );

  const fillAddress = async (lat: number, lng: number) => {
    setGeocoding(true);
    try {
      const result = await reverseGeocode(lat, lng);
      if (result.address) {
        set("address", result.address);
        if (!form.area && result.city) set("area", result.city);
      } else {
        notify("آدرس خودکار در دسترس نبود؛ آدرس را دستی وارد کنید.", "info");
      }
    } catch {
      notify("دریافت آدرس از نقشه ناموفق بود.", "error");
    } finally {
      setGeocoding(false);
    }
  };

  const locate = async () => {
    setLocating(true);
    try {
      const position = await deviceLocation();
      setForm((prev) => ({ ...prev, lat: position.lat, lng: position.lng }));
      setHasLocation(true);
      notify(`موقعیت دستگاه ثبت شد (دقت حدود ${fa(position.accuracy)} متر).`);
      await fillAddress(position.lat, position.lng);
    } catch (error) {
      notify(error instanceof Error ? error.message : "خطا در دریافت موقعیت", "error");
    } finally {
      setLocating(false);
    }
  };

  const submit = () => {
    if (!form.name.trim()) {
      notify("نام مشتری را وارد کنید.", "error");
      return;
    }
    if (!form.phone.trim()) {
      notify("شماره تماس مشتری الزامی است.", "error");
      return;
    }
    if (!form.address.trim()) {
      notify("آدرس مشتری را وارد کنید.", "error");
      return;
    }
    setSaving(true);
    try {
      if (customer) {
        updateCustomer(customer.id, form);
        notify(`اطلاعات «${form.name}» به‌روزرسانی شد.`);
        onSaved?.({ ...customer, ...form });
      } else {
        const created = addCustomer(form);
        notify(`مشتری «${created.name}» با کد ${created.code} ثبت شد.`);
        onSaved?.(created);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={customer ? `ویرایش مشتری ${customer.name}` : "ثبت مشتری جدید"}
      subtitle="اطلاعات تماس، آدرس و موقعیت جغرافیایی مشتری را ثبت کنید"
      width="max-w-3xl"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="button" className="btn-primary" onClick={submit} disabled={saving}>
            <Icon name="check" className="h-4 w-4" />
            {customer ? "ذخیره تغییرات" : "ثبت مشتری"}
          </button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="نام فروشگاه / مشتری *">
          <input
            className="input"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="مثلاً سوپرمارکت آفتاب"
          />
        </Field>
        <Field label="نوع مشتری">
          <select
            className="input"
            value={form.type}
            onChange={(e) => set("type", e.target.value as CustomerType)}
          >
            {customerTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </Field>
        <Field label="نام مسئول خرید">
          <input
            className="input"
            value={form.contact}
            onChange={(e) => set("contact", e.target.value)}
            placeholder="نام رابط فروشگاه"
          />
        </Field>
        <Field label="شماره تماس *">
          <input
            className="input"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
            placeholder="0912-000-0000"
            dir="ltr"
          />
        </Field>
        <Field label="فروشنده مسئول">
          <select
            className="input"
            value={form.ownerId}
            onChange={(e) => set("ownerId", e.target.value)}
            disabled={currentUser?.role === "sales"}
          >
            {state.salespeople.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name} — {person.region}
              </option>
            ))}
          </select>
        </Field>
        <Field label="منطقه / محله">
          <input
            className="input"
            value={form.area}
            onChange={(e) => set("area", e.target.value)}
            placeholder="مثلاً سعادت‌آباد"
          />
        </Field>
        <Field label="سقف اعتبار (تومان)" className="sm:col-span-1">
          <input
            className="input"
            value={form.creditLimit ? fa(form.creditLimit) : ""}
            onChange={(e) => set("creditLimit", parseNumber(e.target.value))}
            inputMode="numeric"
            placeholder="۰"
          />
        </Field>
        <Field label="مختصات جغرافیایی" hint="با کلیک روی نقشه یا GPS دستگاه پر می‌شود">
          <div className="flex gap-2">
            <input
              className="input font-mono text-xs"
              value={`${form.lat.toFixed(5)}, ${form.lng.toFixed(5)}`}
              readOnly
              dir="ltr"
            />
            <button
              type="button"
              onClick={locate}
              className="btn-outline shrink-0 px-3"
              title="دریافت موقعیت GPS دستگاه"
            >
              <Icon name={locating ? "refresh" : "location"} className={cn("h-4 w-4", locating && "animate-spin")} />
            </button>
          </div>
        </Field>
        <Field label="آدرس کامل *" className="sm:col-span-2">
          <div className="flex gap-2">
            <textarea
              className="input min-h-[74px] resize-y"
              value={form.address}
              onChange={(e) => set("address", e.target.value)}
              placeholder="خیابان، کوچه، پلاک و واحد"
            />
            <button
              type="button"
              onClick={() => fillAddress(form.lat, form.lng)}
              disabled={geocoding || !hasLocation}
              className="btn-outline h-fit shrink-0 px-3 text-[11px]"
            >
              <Icon name={geocoding ? "refresh" : "map"} className={cn("h-4 w-4", geocoding && "animate-spin")} />
              آدرس از نقشه
            </button>
          </div>
        </Field>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-600">انتخاب موقعیت روی نقشه</p>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "badge",
                hasLocation ? "bg-brand-50 text-brand-700" : "bg-amber-50 text-amber-700",
              )}
            >
              <Icon name={hasLocation ? "check" : "pin"} className="h-3 w-3" />
              {hasLocation ? "موقعیت ثبت شده" : "موقعیت هنوز انتخاب نشده"}
            </span>
            <button type="button" onClick={locate} className="btn-soft px-2.5 py-1.5 text-[11px]">
              <Icon name="location" className="h-3.5 w-3.5" />
              GPS دستگاه
            </button>
          </div>
        </div>
        <MapView
          pins={nearbyPins}
          picked={hasLocation ? { lat: form.lat, lng: form.lng } : null}
          pickMode
          height={280}
          showLocate
          onPick={(lat, lng) => {
            setForm((prev) => ({ ...prev, lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }));
            setHasLocation(true);
          }}
        />
        <p className="mt-2 text-[10px] text-slate-400">
          موقعیت ثبت‌شده برای مسیریابی راننده و تحلیل پراکندگی مشتریان استفاده می‌شود.
        </p>
      </div>

      <Field label="یادداشت تحویل" className="mt-4">
        <textarea
          className="input min-h-[64px]"
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="ساعت تحویل، شرایط پرداخت یا نکات انبار"
        />
      </Field>
    </Modal>
  );
}
