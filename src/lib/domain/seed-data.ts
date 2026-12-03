import type {
  AppState,
  Customer,
  Driver,
  Order,
  OrderItem,
  OrderStatus,
  Payment,
  PaymentMethod,
  Product,
  Salesperson,
} from "./types";

const DAY = 86_400_000;

const at = (dayOffset: number, hour = 10, minute = 0) => {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return new Date(d.getTime() + dayOffset * DAY).toISOString();
};
const dateOnly = (dayOffset: number) => at(dayOffset).slice(0, 10);

export const salespeople: Salesperson[] = [
  {
    id: "s1",
    name: "مریم رضایی",
    phone: "0912-418-6620",
    region: "شمال و مرکز تهران",
    target: 900_000_000,
    color: "#147152",
  },
  {
    id: "s2",
    name: "علی کریمی",
    phone: "0913-772-1150",
    region: "غرب تهران",
    target: 750_000_000,
    color: "#2f7fbf",
  },
  {
    id: "s3",
    name: "سارا محمدی",
    phone: "0935-260-9941",
    region: "شرق تهران",
    target: 680_000_000,
    color: "#c2703a",
  },
];

export const drivers: Driver[] = [
  {
    id: "d1",
    name: "حسین نوری",
    phone: "0912-660-4412",
    vehicle: "ون یخچالی ایویکو",
    plate: "۳۴ ع ۷۲۱ ایران ۱۱",
    capacity: 1200,
    color: "#147152",
  },
  {
    id: "d2",
    name: "رضا شریفی",
    phone: "0919-204-7731",
    vehicle: "کامیونت هیوندای",
    plate: "۲۲ ب ۴۱۸ ایران ۱۱",
    capacity: 2400,
    color: "#2f7fbf",
  },
  {
    id: "d3",
    name: "مهدی اکبری",
    phone: "0933-117-8825",
    vehicle: "نیسان زامیاد",
    plate: "۱۱ ج ۹۰۴ ایران ۱۱",
    capacity: 1600,
    color: "#c2703a",
  },
];

type Spec = {
  name: string;
  brand: string;
  category: string;
  unit: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  expiryDays?: number;
  sku: string;
  supplier: string;
};

const productSpecs: Spec[] = [
  { name: "برنج هاشمی درجه یک ۱۰ کیلویی", brand: "گلستان", category: "غلات و برنج", unit: "کیسه", price: 1_450_000, cost: 1_180_000, stock: 340, minStock: 60, sku: "RIC-1001", supplier: "کشت و صنعت گلستان" },
  { name: "روغن سرخ‌کردنی ۵ لیتری", brand: "لادن", category: "روغن", unit: "گالن", price: 720_000, cost: 590_000, stock: 28, minStock: 40, sku: "OIL-2004", supplier: "بهنوش غرب" },
  { name: "رب گوجه ۸۰۰ گرمی (کارتن ۱۲)", brand: "دلوسه", category: "کنسرو و رب", unit: "کارتن", price: 840_000, cost: 690_000, stock: 96, minStock: 25, sku: "TOM-3010", supplier: "دلوسه آذربایجان" },
  { name: "ماکارونی ۷۰۰ گرمی (کارتن ۲۰)", brand: "زر ماکارون", category: "غلات و برنج", unit: "کارتن", price: 760_000, cost: 610_000, stock: 150, minStock: 30, sku: "PAS-1077", supplier: "زر ماکارون" },
  { name: "چای ممتاز ۵۰۰ گرمی", brand: "گلستان", category: "خواربار", unit: "بسته", price: 920_000, cost: 740_000, stock: 210, minStock: 40, sku: "TEA-4102", supplier: "گلستان" },
  { name: "شکر سفید ۱۰ کیلویی", brand: "پاک", category: "خواربار", unit: "کیسه", price: 660_000, cost: 540_000, stock: 180, minStock: 40, sku: "SUG-4020", supplier: "قند پارس" },
  { name: "عدس ۹۰۰ گرمی (کارتن ۱۲)", brand: "بیژن", category: "خواربار", unit: "کارتن", price: 580_000, cost: 460_000, stock: 78, minStock: 20, sku: "LEG-4031", supplier: "بیژن" },
  { name: "تن ماهی ۱۸۰ گرمی (کارتن ۴۸)", brand: "شیلان", category: "کنسرو و رب", unit: "کارتن", price: 2_450_000, cost: 2_050_000, stock: 12, minStock: 30, sku: "TUN-3008", supplier: "شیلان چابهار" },
  { name: "پنیر سفید ۴۰۰ گرمی (کارتن ۲۴)", brand: "میهن", category: "لبنیات", unit: "کارتن", price: 1_180_000, cost: 980_000, stock: 24, minStock: 30, expiryDays: 12, sku: "CHS-5002", supplier: "پگاه تهران" },
  { name: "ماست پرچرب ۲ کیلویی (کارتن ۶)", brand: "دامداران", category: "لبنیات", unit: "کارتن", price: 540_000, cost: 430_000, stock: 62, minStock: 20, expiryDays: 6, sku: "YOG-5010", supplier: "دامداران" },
  { name: "آبمیوه نکتار ۱ لیتری (کارتن ۱۲)", brand: "سن‌ایچ", category: "نوشیدنی", unit: "کارتن", price: 690_000, cost: 560_000, stock: 130, minStock: 25, expiryDays: 28, sku: "JUI-6004", supplier: "سن‌ایچ" },
  { name: "بیسکویت کرم‌دار (کارتن ۲۴)", brand: "مینو", category: "تنقلات", unit: "کارتن", price: 430_000, cost: 340_000, stock: 240, minStock: 50, sku: "BIS-7002", supplier: "مینو" },
  { name: "خیارشور ۶۸۰ گرمی (کارتن ۱۲)", brand: "یک و یک", category: "کنسرو و رب", unit: "کارتن", price: 610_000, cost: 480_000, stock: 88, minStock: 20, sku: "PCK-3022", supplier: "یک و یک" },
  { name: "شیر خشک صنعتی ۲۵ کیلویی", brand: "پگاه", category: "لبنیات", unit: "کیسه", price: 3_200_000, cost: 2_750_000, stock: 8, minStock: 15, expiryDays: 90, sku: "MLK-5020", supplier: "پگاه" },
  { name: "سس مایونز ۹۰۰ گرمی (کارتن ۶)", brand: "بهروز", category: "کنسرو و رب", unit: "کارتن", price: 780_000, cost: 640_000, stock: 104, minStock: 20, sku: "MAY-3033", supplier: "بهروز" },
  { name: "تخم‌مرغ ۳۰ عددی", brand: "طلایی", category: "پروتئین", unit: "بسته", price: 235_000, cost: 195_000, stock: 90, minStock: 40, expiryDays: 9, sku: "EGG-8001", supplier: "مرغداری طلایی" },
];

export const products: Product[] = productSpecs.map((p, i) => ({
  id: `p${i + 1}`,
  sku: p.sku,
  name: p.name,
  brand: p.brand,
  category: p.category,
  unit: p.unit,
  price: p.price,
  cost: p.cost,
  stock: p.stock,
  minStock: p.minStock,
  expiry: p.expiryDays ? dateOnly(p.expiryDays) : dateOnly(210 + i * 12),
  batch: `B-${1400 + i}-${(i % 7) + 1}`,
  supplier: p.supplier,
}));

type CustomerSpec = [name: string, type: Customer["type"], area: string, address: string, lat: number, lng: number, owner: string, credit: number, contact: string, phone: string];

const customerSpecs: CustomerSpec[] = [
  ["سوپرمارکت آفتاب", "سوپرمارکت", "ولنجک", "تهران، خیابان ولیعصر، نرسیده به میدان شهید بهشتی، پلاک ۱۲۰", 35.7448, 51.4215, "s1", 120_000_000, "اکبر احمدی", "0912-204-7781"],
  ["هایپر پارس", "هایپر", "سعادت‌آباد", "تهران، سعادت‌آباد، بلوار دریا، نبش کوچه ماهیار، پلاک ۸", 35.7801, 51.3712, "s1", 300_000_000, "سعید پارسی", "0912-330-4412"],
  ["رستوران باغ ایرانی", "رستوران", "جردن", "تهران، خیابان جردن، نبش خیابان ناهید، مجتمع ایراندخت", 35.7695, 51.418, "s1", 150_000_000, "شهرام کیانی", "0935-118-9920"],
  ["بقالی کریمی", "بقالی", "یوسف‌آباد", "تهران، یوسف‌آباد، خیابان اسدآبادی، کوچه ۲۱، پلاک ۱۹", 35.731, 51.397, "s2", 40_000_000, "حسن کریمی", "0919-440-1120"],
  ["کافه رست شب", "کافه", "کریم‌خان", "تهران، خیابان کریم‌خان زند، بین میرزای شیرازی و سپهبد قرنی، پلاک ۱۴۶", 35.723, 51.418, "s2", 60_000_000, "نگار سلطانی", "0912-771-3390"],
  ["سوپرمارکت نگین", "سوپرمارکت", "نارمک", "تهران، نارمک، میدان هفت‌حوض، خیابان آیت، پلاک ۴۵", 35.745, 51.49, "s2", 80_000_000, "مجید نوری", "0936-220-7788"],
  ["هایپر بازار تهران", "هایپر", "ونک", "تهران، میدان ونک، خیابان گاندی جنوبی، پلاک ۲۲", 35.757, 51.41, "s3", 260_000_000, "فرهاد رستمی", "0912-889-4411"],
  ["فروشگاه زنجیره‌ای رفاه", "فروشگاه زنجیره‌ای", "صادقیه", "تهران، بلوار فردوس غرب، بین فتح و اشرفی اصفهانی، شعبه رفاه ۲۲", 35.716, 51.34, "s3", 400_000_000, "محسن رفاهی", "0913-556-2121"],
  ["رستوران کباب‌سرای ارس", "رستوران", "تجریش", "تهران، تجریش، خیابان دربند، نرسیده به میدان، پلاک ۶", 35.798, 51.434, "s1", 130_000_000, "بابک ارس", "0912-660-9911"],
  ["بقالی صادقی", "بقالی", "شهرزیبا", "تهران، شهرزیبا، بلوار تعاون، کوچه حیدری، پلاک ۳۱", 35.729, 51.308, "s2", 35_000_000, "رضا صادقی", "0919-882-3344"],
  ["کافه لابی", "کافه", "ونک", "تهران، خیابان ونک، برج نگین، طبقه همکف، واحد ۴", 35.752, 51.405, "s3", 55_000_000, "آیدا شفیعی", "0938-110-2570"],
  ["سوپرمارکت مهر", "سوپرمارکت", "تهرانپارس", "تهران، تهرانپارس، فلکه دوم، خیابان ۱۷۲ شرقی، پلاک ۷۸", 35.738, 51.525, "s2", 90_000_000, "مهدی مهرابی", "0912-441-0066"],
  ["هایپر شهروند", "هایپر", "اکباتان", "تهران، شهرک اکباتان، فاز ۲، بلوار اصلی، مجتمع تجاری کوهسار", 35.706, 51.312, "s1", 220_000_000, "لیدا شهرابی", "0912-330-5544"],
  ["رستوران دریای شمال", "رستوران", "سهروردی", "تهران، خیابان سهروردی شمالی، نبش کوچه هویزه، پلاک ۱۰۳", 35.73, 51.44, "s3", 110_000_000, "کامران دریایی", "0913-664-8899"],
  ["سوپرمارکت میلاد", "سوپرمارکت", "پونک", "تهران، بلوار پونک باختری، خیابان همیلا، پلاک ۵۵", 35.756, 51.33, "s3", 70_000_000, "امیر میلادی", "0912-118-7744"],
  ["بقالی بهار", "بقالی", "شریعتی", "تهران، خیابان شریعتی، بالاتر از حسینیه ارشاد، کوچه بهار، پلاک ۱۲", 35.741, 51.456, "s2", 45_000_000, "زهرا بهاری", "0919-447-6633"],
];

export const customers: Customer[] = customerSpecs.map(([name, type, area, address, lat, lng, ownerId, creditLimit, contact, phone], i) => ({
  id: `c${i + 1}`,
  code: `CUS-${1040 + i}`,
  name,
  type,
  area,
  address,
  lat,
  lng,
  ownerId,
  creditLimit,
  contact,
  phone,
  notes:
    i % 4 === 0
      ? "تحویل بار فقط تا ساعت ۱۳ انجام می‌شود. فاکتور رسمی لازم دارد."
      : i % 3 === 0
        ? "بار در انبار پشتی تخلیه شود؛ مسئول دریافت: آقای احمدی."
        : "",
  createdAt: at(-(240 - i * 9), 9),
}));

const priceOf = (productId: string) => products.find((p) => p.id === productId)!.price;

type OrderSpec = {
  customerId: string;
  daysAgo: number;
  status: OrderStatus;
  items: [string, number][];
  driverId?: string;
  method?: PaymentMethod;
  note?: string;
  hour?: number;
};

const orderSpecs: OrderSpec[] = [
  { customerId: "c2", daysAgo: 0, status: "confirmed", items: [["p1", 24], ["p2", 12], ["p12", 10], ["p5", 6]], method: "چک", hour: 9 },
  { customerId: "c7", daysAgo: 0, status: "loaded", items: [["p3", 8], ["p4", 10], ["p15", 6], ["p6", 8]], driverId: "d2", method: "واریز بانکی", hour: 8 },
  { customerId: "c1", daysAgo: 0, status: "delivering", items: [["p9", 4], ["p10", 6], ["p16", 10]], driverId: "d1", method: "نقدی", hour: 8 },
  { customerId: "c5", daysAgo: 0, status: "confirmed", items: [["p14", 2], ["p11", 6], ["p12", 4]], method: "کارت به کارت", hour: 11 },
  { customerId: "c3", daysAgo: 1, status: "delivered", items: [["p1", 12], ["p8", 2], ["p13", 4], ["p2", 6]], driverId: "d3", method: "نقدی", hour: 10 },
  { customerId: "c8", daysAgo: 1, status: "delivered", items: [["p4", 20], ["p6", 15], ["p5", 10], ["p12", 15]], driverId: "d2", method: "چک", hour: 12 },
  { customerId: "c9", daysAgo: 2, status: "delivered", items: [["p1", 8], ["p2", 8], ["p9", 3]], driverId: "d1", method: "نقدی", hour: 9 },
  { customerId: "c6", daysAgo: 2, status: "canceled", items: [["p11", 5], ["p12", 6]], note: "مشتری مغازه را موقتاً تعطیل کرد.", hour: 16 },
  { customerId: "c11", daysAgo: 3, status: "delivered", items: [["p14", 1], ["p11", 4], ["p15", 3]], driverId: "d3", method: "کارت به کارت", hour: 13 },
  { customerId: "c13", daysAgo: 3, status: "delivered", items: [["p1", 18], ["p2", 10], ["p8", 3], ["p12", 12], ["p16", 12]], driverId: "d2", method: "چک", hour: 11 },
  { customerId: "c4", daysAgo: 4, status: "delivered", items: [["p6", 4], ["p5", 3], ["p12", 5]], driverId: "d1", method: "نقدی", hour: 15 },
  { customerId: "c14", daysAgo: 4, status: "delivered", items: [["p3", 6], ["p4", 8], ["p13", 3], ["p15", 2]], driverId: "d3", method: "نقدی", hour: 10 },
  { customerId: "c16", daysAgo: 5, status: "delivered", items: [["p11", 3], ["p12", 4], ["p16", 6]], driverId: "d1", method: "نقدی", hour: 14 },
  { customerId: "c15", daysAgo: 5, status: "delivered", items: [["p1", 10], ["p5", 4], ["p7", 3]], driverId: "d2", method: "چک", hour: 9 },
  { customerId: "c12", daysAgo: 6, status: "delivered", items: [["p3", 5], ["p4", 6], ["p15", 4], ["p6", 5]], driverId: "d3", method: "نقدی", hour: 16 },
  { customerId: "c10", daysAgo: 7, status: "delivered", items: [["p12", 3], ["p11", 2], ["p5", 2]], driverId: "d1", method: "نقدی", hour: 12 },
  { customerId: "c1", daysAgo: 9, status: "delivered", items: [["p1", 6], ["p2", 4], ["p9", 2], ["p16", 8]], driverId: "d1", method: "نقدی", hour: 10 },
  { customerId: "c7", daysAgo: 11, status: "delivered", items: [["p4", 12], ["p6", 10], ["p5", 6], ["p12", 8]], driverId: "d2", method: "چک", hour: 11 },
  { customerId: "c2", daysAgo: 14, status: "delivered", items: [["p1", 30], ["p2", 18], ["p8", 4], ["p12", 20], ["p10", 5]], driverId: "d2", method: "چک", hour: 9 },
  { customerId: "c5", daysAgo: 18, status: "delivered", items: [["p11", 8], ["p12", 6], ["p14", 2]], driverId: "d3", method: "کارت به کارت", hour: 13 },
  { customerId: "c3", daysAgo: 21, status: "delivered", items: [["p1", 10], ["p8", 2], ["p15", 3]], driverId: "d3", method: "نقدی", hour: 12 },
  { customerId: "c13", daysAgo: 24, status: "delivered", items: [["p4", 15], ["p6", 12], ["p13", 6], ["p16", 10]], driverId: "d2", method: "چک", hour: 10 },
  { customerId: "c6", daysAgo: 0, status: "draft", items: [["p1", 5], ["p2", 3]], method: "نقدی", hour: 12 },
  { customerId: "c4", daysAgo: 0, status: "draft", items: [["p7", 4], ["p13", 3]], method: "نقدی", hour: 13 },
];

export const orders: Order[] = orderSpecs.map((spec, i) => {
  const items: OrderItem[] = spec.items.map(([productId, qty]) => ({
    productId,
    qty,
    price: priceOf(productId),
  }));
  const createdAt = at(-spec.daysAgo, spec.hour ?? 10, (i * 7) % 60);
  return {
    id: `o${i + 1}`,
    code: `INV-${1480 + i}`,
    customerId: spec.customerId,
    salesId: customers.find((c) => c.id === spec.customerId)!.ownerId,
    driverId: spec.driverId ?? null,
    items,
    status: spec.status,
    createdAt,
    deliveryDate: createdAt.slice(0, 10),
    deliveredAt: spec.status === "delivered" ? createdAt : null,
    method: spec.method ?? "نقدی",
    note: spec.note ?? "",
  };
});

type PaymentSpec = [customerId: string, daysAgo: number, amount: number, method: PaymentMethod, note: string];

const paymentSpecs: PaymentSpec[] = [
  ["c8", 1, 45_000_000, "چک", "چک ۴۵ روزه بانک ملت"],
  ["c3", 1, 20_000_000, "نقدی", "تسویه بخشی از فاکتور INV-1484"],
  ["c13", 2, 35_000_000, "چک", "وصول چک قبلی"],
  ["c9", 2, 12_000_000, "نقدی", "دریافت نقدی توسط فروشنده"],
  ["c14", 4, 18_000_000, "کارت به کارت", "واریز به حساب فروشگاه"],
  ["c7", 6, 60_000_000, "واریز بانکی", "واریز پایا"],
  ["c1", 8, 10_000_000, "نقدی", "علی‌الحساب"],
  ["c15", 5, 8_000_000, "نقدی", "تسویه فاکتور کوچک"],
  ["c2", 12, 90_000_000, "چک", "چک ۶۰ روزه"],
  ["c12", 6, 9_500_000, "نقدی", "دریافت نقدی"],
];

export const payments: Payment[] = paymentSpecs.map(([customerId, daysAgo, amount, method, note], i) => ({
  id: `pay${i + 1}`,
  customerId,
  salesId: customers.find((c) => c.id === customerId)!.ownerId,
  amount,
  method,
  note,
  createdAt: at(-daysAgo, 12, i * 5),
  orderId: null,
}));

export function buildSeed(): AppState {
  const recentOrders = [...orders]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);
  const activities = [
    ...recentOrders.map((o, i) => ({
      id: `act-o${i}`,
      at: o.createdAt,
      kind: "order" as const,
      text: `سفارش ${o.code} برای ${customers.find((c) => c.id === o.customerId)!.name} ثبت شد`,
      actor: salespeople.find((s) => s.id === o.salesId)!.name,
    })),
    {
      id: "act-1",
      at: at(0, 8, 15),
      kind: "delivery" as const,
      text: "بارگیری مسیر غرب تهران با کامیونت هیوندای آغاز شد",
      actor: "رضا شریفی",
    },
    {
      id: "act-2",
      at: at(-1, 17, 30),
      kind: "stock" as const,
      text: "هشدار موجودی: روغن سرخ‌کردنی ۵ لیتری به زیر حد بحرانی رسید",
      actor: "سیستم",
    },
    {
      id: "act-3",
      at: at(-1, 14, 10),
      kind: "payment" as const,
      text: "دریافت چک ۴۵ میلیون تومانی از فروشگاه زنجیره‌ای رفاه",
      actor: "سارا محمدی",
    },
    {
      id: "act-4",
      at: at(-2, 11, 0),
      kind: "customer" as const,
      text: "مشتری جدید «کافه لابی» با موقعیت GPS ثبت شد",
      actor: "سارا محمدی",
    },
  ].sort((a, b) => b.at.localeCompare(a.at));

  return {
    products: products.map((p) => ({ ...p })),
    customers: customers.map((c) => ({ ...c })),
    salespeople,
    drivers,
    orders: orders.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) })),
    payments: payments.map((p) => ({ ...p })),
    activities,
    session: null,
  };
}
