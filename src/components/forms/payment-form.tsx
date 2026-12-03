"use client";

import { useEffect, useMemo, useState } from "react";
import { useCrm } from "@/lib/store/crm-provider";
import { customerDebt, visibleCustomers } from "@/lib/domain/selectors";
import { methodOptions, money, parseNumber } from "@/lib/utils/format";
import type { PaymentMethod } from "@/lib/domain/types";
import { Field, Modal } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icons";

interface Props {
  open: boolean;
  onClose: () => void;
  customerId?: string | null;
}

export function PaymentForm({ open, onClose, customerId }: Props) {
  const { state, currentUser, addPayment, notify } = useCrm();
  const customers = useMemo(() => visibleCustomers(state), [state]);
  const [selected, setSelected] = useState(customerId ?? customers[0]?.id ?? "");
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<PaymentMethod>("نقدی");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open) return;
    setSelected(customerId ?? customers[0]?.id ?? "");
    setAmount(0);
    setMethod("نقدی");
    setNote("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, customerId]);

  const debt = selected ? customerDebt(state, selected) : 0;
  const customer = state.customers.find((c) => c.id === selected);

  const submit = () => {
    if (!customer) {
      notify("مشتری را انتخاب کنید.", "error");
      return;
    }
    if (amount <= 0) {
      notify("مبلغ دریافتی را وارد کنید.", "error");
      return;
    }
    const salesId = currentUser?.role === "sales" ? currentUser.userId : customer.ownerId;
    addPayment({ customerId: customer.id, salesId, amount, method, note });
    notify(`${money(amount)} از ${customer.name} دریافت و در حساب ثبت شد.`);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ثبت دریافت وجه"
      subtitle="پرداخت مشتری به‌صورت خودکار از مانده حساب کسر می‌شود"
      width="max-w-xl"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="button" className="btn-primary" onClick={submit}>
            <Icon name="wallet" className="h-4 w-4" />
            ثبت دریافت
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="مشتری">
          <select className="input" value={selected} onChange={(e) => setSelected(e.target.value)}>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.area}
              </option>
            ))}
          </select>
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3 text-xs">
          <span className="text-slate-500">
            مانده حساب: <span className="font-bold text-slate-800">{money(Math.max(0, debt))}</span>
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setAmount(Math.max(0, debt))}
              className="rounded-lg bg-white px-2 py-1 text-[10px] font-semibold text-brand-700 shadow-sm"
            >
              تسویه کامل
            </button>
            <button
              type="button"
              onClick={() => setAmount(Math.round(debt / 2))}
              className="rounded-lg bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 shadow-sm"
            >
              نصف مانده
            </button>
          </div>
        </div>

        <Field label="مبلغ دریافتی (تومان)">
          <input
            className="input text-lg font-bold"
            value={amount || ""}
            onChange={(e) => setAmount(parseNumber(e.target.value))}
            inputMode="numeric"
            dir="ltr"
            placeholder="0"
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="روش پرداخت">
            <select className="input" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              {methodOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </Field>
          <Field label="توضیح / شماره چک">
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="اختیاری" />
          </Field>
        </div>

        {amount > debt ? (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-700">
            مبلغ وارد‌شده بیشتر از مانده حساب است و به‌عنوان اعتبار مشتری ثبت می‌شود.
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
