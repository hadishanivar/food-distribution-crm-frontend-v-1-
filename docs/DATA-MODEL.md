# مدل داده پارمیس CRM

منبع حقیقت تایپ‌ها: [`src/lib/domain/types.ts`](../src/lib/domain/types.ts)
منبع محاسبات: [`src/lib/domain/selectors.ts`](../src/lib/domain/selectors.ts)
داده نمونه: [`src/lib/domain/seed-data.ts`](../src/lib/domain/seed-data.ts)

---

## موجودیت‌ها

### `Customer` — مشتری

| فیلد | نوع | توضیح |
| --- | --- | --- |
| `id` | `string` | شناسه داخلی |
| `code` | `string` | کد مشتری (مثل `CUS-1040`) |
| `name` | `string` | نام فروشگاه/مشتری |
| `type` | `CustomerType` | سوپرمارکت، هایپر، رستوران، کافه، بقالی، فروشگاه زنجیره‌ای |
| `ownerId` | `string` | شناسه فروشنده مسئول |
| `contact` | `string` | نام مسئول خرید |
| `phone` | `string` | تلفن تماس |
| `address` | `string` | آدرس کامل (قابل تکمیل از نقشه) |
| `area` | `string` | منطقه/محله |
| `lat`, `lng` | `number` | مختصات جغرافیایی |
| `creditLimit` | `number` | سقف اعتبار (تومان) |
| `notes` | `string` | یادداشت تحویل |
| `createdAt` | `ISO date` | تاریخ ثبت |

### `Product` — کالا

| فیلد | نوع | توضیح |
| --- | --- | --- |
| `id`, `sku` | `string` | شناسه و کد کالا |
| `name`, `brand` | `string` | نام و برند |
| `category` | `string` | گروه کالایی (غلات، لبنیات، کنسرو، …) |
| `unit` | `string` | واحد شمارش (کارتن/کیسه/بسته/گالن) |
| `price`, `cost` | `number` | قیمت فروش و خرید |
| `stock` | `number` | موجودی فیزیکی انبار |
| `minStock` | `number` | حد بحرانی برای هشدار سفارش |
| `expiry` | `string \| null` | تاریخ انقضا |
| `batch`, `supplier` | `string` | شماره بچ و تامین‌کننده |

### `Order` — فاکتور/سفارش

| فیلد | نوع | توضیح |
| --- | --- | --- |
| `id`, `code` | `string` | شناسه و شماره فاکتور (`INV-1480`) |
| `customerId` | `string` | مشتری |
| `salesId` | `string` | فروشنده صادرکننده |
| `driverId` | `string \| null` | راننده تخصیص‌یافته |
| `items` | `OrderItem[]` | `{ productId, qty, price }` |
| `status` | `OrderStatus` | وضعیت (جدول زیر) |
| `createdAt` | `ISO date` | زمان صدور |
| `deliveryDate` | `YYYY-MM-DD` | تاریخ تحویل |
| `deliveredAt` | `ISO date \| null` | زمان تأیید تحویل |
| `method` | `PaymentMethod` | نقدی، کارت به کارت، چک، واریز بانکی |
| `note` | `string` | توضیحات |

### `Payment` — دریافت وجه

| فیلد | نوع | توضیح |
| --- | --- | --- |
| `id` | `string` | شناسه پرداخت |
| `customerId`, `salesId` | `string` | مشتری و فروشنده دریافت‌کننده |
| `amount` | `number` | مبلغ |
| `method` | `PaymentMethod` | روش پرداخت |
| `createdAt` | `ISO date` | تاریخ دریافت |
| `note` | `string` | شماره چک یا توضیح |
| `orderId` | `string \| null` | اتصال اختیاری به فاکتور |

### `Salesperson` / `Driver`

| موجودیت | فیلدها |
| --- | --- |
| `Salesperson` | `id`, `name`, `phone`, `region`, `target` (هدف فروش ماهانه), `color` (رنگ روی نقشه) |
| `Driver` | `id`, `name`, `phone`, `vehicle`, `plate`, `capacity` (ظرفیت بار), `color` |

### `Activity` — فید فعالیت

`{ id, at, kind: "order" | "delivery" | "payment" | "customer" | "stock", text, actor }`

### `AppState` — ریشه وضعیت

```ts
interface AppState {
  products: Product[];
  customers: Customer[];
  orders: Order[];
  payments: Payment[];
  salespeople: Salesperson[];
  drivers: Driver[];
  activities: Activity[];
  session: { role: Role; userId: string } | null;
}
```

### `Session` و نقش‌ها

| نقش | شناسه کاربر در دمو | دسترسی |
| --- | --- | --- |
| `manager` | `m1` | همه صفحات |
| `sales` | `s1` / `s2` / `s3` | داشبورد، مشتریان، نقشه، سفارش‌ها، ارسال (خواندنی)، مالی، گزارش‌ها — فقط داده خودش |
| `warehouse` | `w1` | سفارش‌ها، ارسال، انبار |
| `driver` | `d1` / `d2` / `d3` | فقط `/delivery` — مسیر خودش |

---

## وضعیت‌های فاکتور (`OrderStatus`)

| مقدار | برچسب | اثر روی موجودی | در مطالبات؟ |
| --- | --- | --- | --- |
| `draft` | پیش‌نویس | بدون اثر | خیر |
| `confirmed` | تایید و رزرو موجودی | رزرو می‌شود | بله |
| `loaded` | بارگیری شده | رزرو باقی می‌ماند | بله |
| `delivering` | در مسیر مشتری | رزرو باقی می‌ماند | بله |
| `delivered` | تحویل شده | از `stock` کسر می‌شود | بله |
| `canceled` | لغو شده | رزرو آزاد می‌شود | خیر |

---

## فرمول‌های محاسباتی

| مقدار | فرمول | محل پیاده‌سازی |
| --- | --- | --- |
| رزرو هر کالا | `Σ qty` روی سفارش‌های `confirmed/loaded/delivering` | `reservedQty` |
| موجودی قابل فروش | `stock − reservedQty` | `availableQty` |
| مبلغ فاکتور | `Σ (qty × price)` | `orderTotal` |
| مانده حساب مشتری | `Σ مبلغ فاکتورهای صادرشده − Σ پرداخت‌ها` | `customerDebt` |
| درصد مصرف اعتبار | `مانده ÷ creditLimit × 100` | `customerStats` |
| ارزش موجودی انبار | `Σ stock × cost` | `inventoryValue` |
| سنین مطالبات | تفکیک فاکتورهای صادرشده در بازه‌های ۱۵/۳۰/۶۰ روز با کسر نسبت پرداخت‌ها | `agingBuckets` |

---

## داده‌های نمونه

| موجودیت | تعداد | نکات |
| --- | --- | --- |
| مشتری | ۱۶ | مشتریان واقعی تهران با مختصات و سه فروشنده |
| کالا | ۱۶ | مواد غذایی؛ چند قلم زیر حد بحرانی و با انقضای نزدیک (ماست، پنیر، تخم‌مرغ) |
| فاکتور | ۲۴ | ترکیبی از پیش‌نویس، تایید، بارگیری، در مسیر، تحویل و لغو |
| پرداخت | ۱۰ | نقدی، چک، کارت به کارت و واریز |
| فروشنده | ۳ | با هدف ماهانه و رنگ اختصاصی نقشه |
| راننده | ۳ | ون یخچالی، کامیونت و نیسان با ظرفیت متفاوت |
| فعالیت | ~۸ | فید اولیه داشبورد |

تاریخ‌ها نسبت به زمان اجرا ساخته می‌شوند (`new Date()`)، بنابراین داشبورد همیشه داده «امروز» و هفت روز اخیر دارد.

---

## مسیر مهاجرت به PostgreSQL

`src/db/schema.ts` نقطه شروع تعریف جداول با Drizzle است. پیشنهاد جدول‌بندی:

```
salespeople, drivers, customers, products,
orders, order_items, payments, activities
```

نکات:
- `order_items` باید `price` را snapshot کند (قیمت لحظه فروش) تا تغییر قیمت کالا فاکتورهای قدیمی را تغییر ندهد.
- برای موجودی، به‌جای فقط `stock`، جدول `stock_movements` (ورود/خروج/رزرو/آزادسازی) پیشنهاد می‌شود.
- مختصات را می‌توان با `PostGIS` ذخیره و برای «مشتریان نزدیک» استفاده کرد.
