# معماری پروژه پارمیس CRM

این سند ساختار فنی، لایه‌ها، جریان داده و نکات توسعه پروژه را توضیح می‌دهد.

---

## ۱. نمای کلی

پروژه یک اپلیکیشن **Next.js App Router** با React 19 و TypeScript است. تمام صفحات پنل، **Client Component** هستند چون وضعیت در مرورگر (Context + `localStorage`) نگهداری می‌شود. فقط دو Route Handler سمت سرور داریم:

| مسیر | نقش |
| --- | --- |
| `GET /api/health` | بررسی سلامت اپ و اتصال دیتابیس (برای healthcheck) |
| `GET /api/geocode?lat=&lng=` | آدرس‌یابی معکوس با Nominatim؛ چون درخواست از سرور ارسال می‌شود، نیاز به کلید و CORS ندارد |

### چرا داده در مرورگر؟

نسخه فعلی یک **فرانت‌اند کامل و قابل نمایش** است. نگهداری state در `localStorage` باعث می‌شود:
- اجرای دمو بدون دیتابیس و مهاجرت (migration) ممکن باشد.
- جریان‌های کاری (ثبت سفارش، رزرو، تحویل، وصول) به‌صورت واقعی و پایدار تجربه شوند.

نقطه اتصال بک‌اند آینده، فایل `src/lib/store/crm-provider.tsx` است؛ اکشن‌های این فایل در آینده به `fetch` روی Route Handlers تبدیل می‌شوند بدون اینکه کامپوننت‌ها تغییر کنند.

---

## ۲. لایه‌ها

```
┌──────────────────────────────────────────────────┐
│ app/  (Server shell + Client pages)              │  مسیرها و ترکیب
├──────────────────────────────────────────────────┤
│ components/  layout · forms · map · ui            │  نمایش
├──────────────────────────────────────────────────┤
│ lib/store/crm-provider.tsx                        │  وضعیت و اکشن‌ها
├──────────────────────────────────────────────────┤
│ lib/domain/  types · seed-data · selectors        │  منطق خالص دامنه
├──────────────────────────────────────────────────┤
│ lib/utils/  format · geo                          │  ابزارها
├──────────────────────────────────────────────────┤
│ db/  (Drizzle + PostgreSQL — رزرو برای آینده)     │  زیرساخت
└──────────────────────────────────────────────────┘
```

### قواعد وابستگی
- `lib/domain` **نباید** از React یا کامپوننت‌ها import بگیرد.
- کامپوننت‌ها **نباید** state را مستقیم تغییر دهند؛ فقط اکشن‌های provider.
- صفحات `app/` مجاز به استفاده از selectors و store هستند.
- `components/ui` نباید به `lib/store` وابسته باشد (به‌جز `Toasts` که عمداً به store متصل است).

---

## ۳. جریان داده

```mermaid
sequenceDiagram
    participant UI as صفحه/فرم
    participant Store as CrmProvider
    participant LS as localStorage
    participant Sel as selectors

    UI->>Store: action (مثلاً createOrder)
    Store->>Store: اعتبارسنجی موجودی/اعتبار
    Store->>Store: به‌روزرسانی state + ثبت Activity
    Store-->>LS: ذخیره snapshot
    LS-->>Store: بارگذاری اولیه (useEffect)
    Store-->>UI: context جدید
    UI->>Sel: محاسبه KPI/گزارش
    Sel-->>UI: داده آماده نمایش
```

### اکشن‌های موجود در store

| اکشن | اثر |
| --- | --- |
| `login(role, userId)` | ساخت نشست و انتخاب کاربر نقش |
| `logout()` | حذف نشست |
| `addCustomer(input)` | افزودن مشتری + کد خودکار `CUS-…` |
| `updateCustomer(id, patch)` | ویرایش اطلاعات/موقعیت |
| `createOrder(input)` | اعتبارسنجی موجودی آزاد، ساخت فاکتور، رزرو موجودی |
| `setOrderStatus(id, status)` | گردش وضعیت؛ در «تحویل» موجودی کسر می‌شود |
| `assignDriver(orderId, driverId)` | تخصیص/حذف راننده |
| `addPayment(input)` | ثبت دریافت و کاهش مانده |
| `adjustStock(productId, delta)` | رسید/خروج موجودی |
| `saveProduct(product)` | افزودن یا ویرایش کالا |
| `resetDemo()` | بازگرداندن داده‌های نمونه (نشست حفظ می‌شود) |
| `notify(message, kind)` | Toast |

### کلید ذخیره‌سازی
`localStorage["parmis-crm-v2"]` → کل `AppState` (بدون فیلدهای مشتق‌شده). ساختار نسخه‌دار است تا تغییرات آینده قابل مهاجرت باشد.

---

## ۴. دسترسی نقش‌محور

- منوها و دسترسی در `src/lib/config/navigation.ts` تعریف شده‌اند (`NAV_ITEMS`, `navForRole`, `isPathAllowed`).
- `AppShell` در هر ناوبری بررسی می‌کند که مسیر برای نقش مجاز است؛ در غیر این صورت به صفحه خانه همان نقش ریدایرکت می‌شود.
- فیلتر داده در سطح **selector** انجام می‌شود، نه فقط UI:
  - فروشنده: `visibleCustomers`, `visibleOrders` با `salesId`
  - راننده: `todayRoute` و سفارش‌های `driverId`
  - مدیر/انبار: دسترسی کامل

> ⚠️ نکته امنیتی: محافظت مسیر در نسخه نمایشی سمت کلاینت است. برای محیط واقعی باید در middleware/سرور اعمال شود.

---

## ۵. نقشه (Leaflet)

`src/components/map/leaflet-map.tsx`:

- Leaflet **به‌صورت داینامیک** در `useEffect` import می‌شود تا SSR نشکند.
- `divIcon` سفارشی (`.crm-pin`) با رنگ فروشنده و شماره توقف.
- دو حالت:
  - **نمایشی**: نشانگر مشتریان + انتخاب و pan به مشتری.
  - **انتخاب موقعیت (`pickMode`)**: کلیک روی نقشه → `onPick(lat,lng)`؛ به‌همراه دکمه «موقعیت من» مبتنی بر Geolocation.
- `fitBounds` فقط زمانی اجرا می‌شود که مجموعه نشانگرها تغییر کند؛ در انتخاب‌های بعدی `panTo` انجام می‌شود تا نقشه «نپرد».
- خط مسیر راننده با `L.polyline` (خط‌چین) رسم می‌شود.
- کاشی‌ها: `https://tile.openstreetmap.org/{z}/{x}/{y}.png` + اعتباردهی متنی در گوشه.

---

## ۶. فاکتور و چاپ

- مسیر فاکتور عمداً **در گروه `(crm)` نیست**: `/invoice/[id]` بدون سایدبار و هدر رندر می‌شود.
- استایل چاپ در `globals.css`:
  - `.no-print` برای دکمه‌ها
  - `.print-sheet` برای حذف سایه/حاشیه
  - `@page { size: A4; margin: 12mm }`

---

## ۷. طراحی و تم

- توکن‌های رنگ (`--color-brand-*`, `--color-sand`, `--color-ink`) و سایه‌ها در `@theme` تعریف شده‌اند.
- کلاس‌های تکرارشونده (`.card`, `.btn-*`, `.input`, `.badge`, `.th`, `.td`) در `@layer components`.
- Tailwind v4 اجازه `@apply` یک کلاس سفارشی در کلاس سفارشی دیگر را نمی‌دهد؛ لهذا کلاس‌های دکمه با انتخابگر گروهی تعریف شده‌اند.
- فونت Vazirmatn از Google Fonts و جهت `dir="rtl"` روی `<html>`.

---

## ۸. چطور یک صفحه جدید اضافه کنیم؟

1. مسیر را زیر `src/app/(crm)/<route>/page.tsx` بسازید.
2. در `src/lib/config/navigation.ts` یک `NavItem` با `icon`, `roles` و در `PAGE_META` عنوان/زیرعنوان اضافه کنید.
3. از `AppShell` به‌عنوان wrapper استفاده کنید و داده را با selectors بگیرید.
4. اگر محاسبه جدیدی لازم است، آن را در `lib/domain/selectors.ts` بنویسید (خالص و قابل تست).

## ۹. چطور یک اکشن دامنه جدید اضافه کنیم؟

1. نوع ورودی را در `lib/domain/types.ts` تعریف کنید.
2. اکشن را در `crm-provider.tsx` پیاده‌سازی و در `CrmContextValue` و `useMemo` اضافه کنید.
3. رویداد مربوطه را با `pushActivity` ثبت کنید تا در فید فعالیت‌ها دیده شود.

## ۱۰. عملکرد و کیفیت

- selectors با `useMemo` در صفحات مصرف می‌شوند تا محاسبات سنگین تکرار نشوند.
- ذخیره‌سازی در `useEffect` انجام می‌شود (نه در هر رندر).
- تمام کامپوننت‌های نقشه با `ResizeObserver` سایز خود را هماهنگ می‌کنند.
- تایپ‌چک سخت‌گیرانه (`strict: true`) و بیلد تولیدی بدون خطا شرط هر تغییر است.
