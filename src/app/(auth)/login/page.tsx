"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useCrm } from "@/lib/store/crm-provider";
import { roleMeta } from "@/lib/utils/format";
import type { Role } from "@/lib/domain/types";
import { Icon, type IconName } from "@/components/ui/icons";
import { Avatar, cn } from "@/components/ui/primitives";

const features: Array<{ icon: IconName; title: string; text: string }> = [
  { icon: "users", title: "پرونده کامل مشتری", text: "آدرس، سقف اعتبار، مانده حساب و تاریخچه خرید" },
  { icon: "map", title: "نقشه و GPS", text: "ثبت موقعیت دقیق فروشگاه با کلیک روی نقشه یا موقعیت دستگاه" },
  { icon: "cart", title: "سفارش و فاکتور", text: "رزرو موجودی، فاکتور قابل چاپ و شرایط پرداخت" },
  { icon: "truck", title: "مسیر راننده", text: "بار هر مقصد، ترتیب تحویل و تأیید دریافت" },
  { icon: "box", title: "انبار هوشمند", text: "هشدار کمبود و نزدیک‌شدن تاریخ مصرف کالاها" },
  { icon: "wallet", title: "مالی و وصول", text: "دریافت وجه، سقف اعتبار و گزارش بدهکاران" },
];

const roleOrder: Role[] = ["manager", "sales", "warehouse", "driver"];

export default function LoginPage() {
  const { state, ready, currentUser, login } = useCrm();
  const router = useRouter();
  const [role, setRole] = useState<Role>("manager");
  const [member, setMember] = useState<string>("");

  useEffect(() => {
    if (ready && currentUser) router.replace(roleMeta[currentUser.role].home);
  }, [ready, currentUser, router]);

  const members = useMemo(() => {
    if (role === "sales") return state.salespeople.map((p) => ({ id: p.id, name: p.name, hint: p.region }));
    if (role === "driver") return state.drivers.map((d) => ({ id: d.id, name: d.name, hint: `${d.vehicle} • ${d.plate}` }));
    return [];
  }, [role, state.salespeople, state.drivers]);

  const activeMember = member || members[0]?.id || "";

  const enter = () => {
    login(role, role === "sales" || role === "driver" ? activeMember : undefined);
    router.replace(roleMeta[role].home);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-brand-950 text-white">
      <div className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-brand-500/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-20 h-[380px] w-[380px] rounded-full bg-emerald-400/15 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:46px_46px]" />

      <div className="relative mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-16">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-300 to-brand-500 text-brand-950 shadow-xl shadow-brand-950/50">
              <Icon name="box" className="h-6.5 w-6.5" strokeWidth={2} />
            </span>
            <div>
              <p className="text-lg font-extrabold">پخش پارمیس</p>
              <p className="text-[11px] text-brand-200/70">سامانه مدیریت ارتباط با مشتری • CRM توزیع مواد غذایی</p>
            </div>
          </div>

          <h1 className="mt-8 text-3xl font-extrabold leading-[1.35] sm:text-4xl sm:leading-[1.3]">
            کل شبکه پخش،
            <span className="mx-2 bg-gradient-to-l from-brand-200 to-emerald-300 bg-clip-text text-transparent">
              از مشتری تا تحویل
            </span>
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-7 text-brand-100/70">
            مدیریت مشتریان و آدرس‌ها، ثبت سفارش و رزرو موجودی، تخصیص راننده و مسیریابی،
            کنترل انبار و وصول مطالبات — با داده‌های نمونه آماده بررسی.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm"
              >
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-400/15 text-brand-200">
                  <Icon name={feature.icon} className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">{feature.title}</p>
                  <p className="mt-0.5 text-[10px] leading-5 text-brand-100/60">{feature.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="w-full rounded-3xl bg-white p-5 text-ink shadow-float sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold">ورود به پنل</h2>
              <p className="mt-1 text-[11px] text-slate-400">نقش خود را انتخاب کنید؛ رمز عبور لازم نیست</p>
            </div>
            <span className="badge bg-brand-50 text-brand-700">
              <Icon name="shield" className="h-3 w-3" />
              نسخه نمایشی
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5">
            {roleOrder.map((item) => {
              const meta = roleMeta[item];
              const active = role === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setRole(item);
                    setMember("");
                  }}
                  className={cn(
                    "flex flex-col items-start gap-1.5 rounded-2xl border p-3 text-right transition",
                    active
                      ? "border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20"
                      : "border-slate-200 bg-white hover:border-brand-300",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-8 w-8 place-items-center rounded-xl",
                      active ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500",
                    )}
                  >
                    <Icon name={meta.icon as IconName} className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-bold text-slate-800">{meta.label}</span>
                  <span className="text-[10px] leading-4 text-slate-400">{meta.desc}</span>
                </button>
              );
            })}
          </div>

          {members.length ? (
            <div className="mt-4 rounded-2xl border border-slate-200 p-3">
              <p className="mb-2 text-[11px] font-semibold text-slate-500">
                {role === "sales" ? "انتخاب فروشنده" : "انتخاب راننده"}
              </p>
              <div className="space-y-1.5">
                {members.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMember(item.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-right transition",
                      activeMember === item.id
                        ? "border-brand-400 bg-brand-50/60"
                        : "border-transparent hover:bg-slate-50",
                    )}
                  >
                    <Avatar name={item.name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-slate-700">{item.name}</span>
                      <span className="block truncate text-[10px] text-slate-400">{item.hint}</span>
                    </span>
                    {activeMember === item.id ? (
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-600 text-white">
                        <Icon name="check" className="h-3 w-3" />
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <button type="button" onClick={enter} className="btn-primary mt-5 w-full py-3 text-sm">
            ورود به پنل {roleMeta[role].label}
            <Icon name="arrowLeft" className="h-4 w-4" />
          </button>

          <div className="mt-4 rounded-xl bg-slate-50 p-3 text-[10px] leading-5 text-slate-500">
            <span className="font-bold text-slate-600">داده‌های نمونه: </span>
            ۱۶ مشتری، ۱۶ کالا، ۲۴ فاکتور و ۳ راننده از پیش ثبت شده‌اند. تمام تغییرات فقط در
            مرورگر شما ذخیره می‌شود و با دکمه «بازنشانی داده‌های نمونه» قابل بازگشت است.
          </div>
        </div>
      </div>
    </div>
  );
}
