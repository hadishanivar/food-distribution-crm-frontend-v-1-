import type { AppState, Customer, Order, OrderStatus, Product, Salesperson } from "./types";

export const ACTIVE_STATUSES: OrderStatus[] = ["confirmed", "loaded", "delivering"];
export const INVOICED_STATUSES: OrderStatus[] = ["confirmed", "loaded", "delivering", "delivered"];

export const orderTotal = (o: Order) => o.items.reduce((sum, i) => sum + i.qty * i.price, 0);
export const orderUnits = (o: Order) => o.items.reduce((sum, i) => sum + i.qty, 0);

const byNewest = (a: Order, b: Order) => b.createdAt.localeCompare(a.createdAt);
const sameDay = (iso: string, day: Date) => {
  const d = new Date(iso);
  return (
    d.getFullYear() === day.getFullYear() &&
    d.getMonth() === day.getMonth() &&
    d.getDate() === day.getDate()
  );
};

export const productById = (state: AppState, id: string) => state.products.find((p) => p.id === id);
export const customerById = (state: AppState, id: string) => state.customers.find((c) => c.id === id);
export const salesById = (state: AppState, id: string) => state.salespeople.find((s) => s.id === id);
export const driverById = (state: AppState, id: string) => state.drivers.find((d) => d.id === id);

export const reservedQty = (state: AppState, productId: string) =>
  state.orders
    .filter((o) => ACTIVE_STATUSES.includes(o.status))
    .flatMap((o) => o.items)
    .filter((i) => i.productId === productId)
    .reduce((sum, i) => sum + i.qty, 0);

export const availableQty = (state: AppState, product: Product) =>
  Math.max(0, product.stock - reservedQty(state, product.id));

export const customerOrders = (state: AppState, customerId: string) =>
  state.orders.filter((o) => o.customerId === customerId && o.status !== "canceled").sort(byNewest);

export const customerPayments = (state: AppState, customerId: string) =>
  state.payments.filter((p) => p.customerId === customerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const customerDebt = (state: AppState, customerId: string) => {
  const invoiced = state.orders
    .filter((o) => o.customerId === customerId && INVOICED_STATUSES.includes(o.status))
    .reduce((sum, o) => sum + orderTotal(o), 0);
  const paid = state.payments
    .filter((p) => p.customerId === customerId)
    .reduce((sum, p) => sum + p.amount, 0);
  return invoiced - paid;
};

export const totalDebt = (state: AppState) =>
  state.customers.reduce((sum, c) => sum + Math.max(0, customerDebt(state, c.id)), 0);

export interface ProductBreakdown {
  product: Product;
  qty: number;
  amount: number;
  orders: number;
}

export const customerBreakdown = (state: AppState, customerId: string): ProductBreakdown[] => {
  const map = new Map<string, ProductBreakdown>();
  for (const order of customerOrders(state, customerId)) {
    for (const item of order.items) {
      const product = productById(state, item.productId);
      if (!product) continue;
      const row = map.get(item.productId) ?? { product, qty: 0, amount: 0, orders: 0 };
      row.qty += item.qty;
      row.amount += item.qty * item.price;
      row.orders += 1;
      map.set(item.productId, row);
    }
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount);
};

export interface CustomerStats {
  orders: Order[];
  count: number;
  deliveredCount: number;
  totalPurchase: number;
  units: number;
  debt: number;
  paid: number;
  creditLimit: number;
  creditUsedPct: number;
  avgBasket: number;
  lastOrder: Order | null;
  breakdown: ProductBreakdown[];
  categories: number;
}

export const customerStats = (state: AppState, customerId: string): CustomerStats => {
  const orders = customerOrders(state, customerId);
  const invoiced = orders.filter((o) => INVOICED_STATUSES.includes(o.status));
  const totalPurchase = invoiced.reduce((sum, o) => sum + orderTotal(o), 0);
  const customer = customerById(state, customerId);
  const debt = customerDebt(state, customerId);
  const paid = state.payments
    .filter((p) => p.customerId === customerId)
    .reduce((sum, p) => sum + p.amount, 0);
  const breakdown = customerBreakdown(state, customerId);
  return {
    orders,
    count: orders.length,
    deliveredCount: orders.filter((o) => o.status === "delivered").length,
    totalPurchase,
    units: invoiced.reduce((sum, o) => sum + orderUnits(o), 0),
    debt,
    paid,
    creditLimit: customer?.creditLimit ?? 0,
    creditUsedPct:
      customer && customer.creditLimit > 0
        ? Math.min(100, Math.round((Math.max(0, debt) / customer.creditLimit) * 100))
        : 0,
    avgBasket: invoiced.length ? Math.round(totalPurchase / invoiced.length) : 0,
    lastOrder: orders[0] ?? null,
    breakdown,
    categories: new Set(breakdown.map((b) => b.product.category)).size,
  };
};

export const visibleCustomers = (state: AppState): Customer[] => {
  const session = state.session;
  if (!session) return [];
  if (session.role === "sales") return state.customers.filter((c) => c.ownerId === session.userId);
  if (session.role === "driver") {
    const ids = new Set(
      state.orders.filter((o) => o.driverId === session.userId && o.status !== "canceled").map((o) => o.customerId),
    );
    return state.customers.filter((c) => ids.has(c.id));
  }
  return state.customers;
};

export const visibleOrders = (state: AppState): Order[] => {
  const session = state.session;
  if (!session) return [];
  if (session.role === "sales") return state.orders.filter((o) => o.salesId === session.userId);
  if (session.role === "driver")
    return state.orders.filter((o) => o.driverId === session.userId && o.status !== "canceled");
  return state.orders;
};

export const salesSeries = (state: AppState, days = 7) => {
  const today = new Date();
  const points: { date: string; label: string; value: number; count: number }[] = [];
  const labelFmt = new Intl.DateTimeFormat("fa-IR", { weekday: "short" });
  const midFmt = new Intl.DateTimeFormat("fa-IR", { day: "numeric", month: "short" });
  const shortFmt = new Intl.DateTimeFormat("fa-IR", { day: "numeric" });
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(today.getTime() - i * 86_400_000);
    const dayOrders = state.orders.filter(
      (o) => sameDay(o.createdAt, day) && o.status !== "canceled" && o.status !== "draft",
    );
    points.push({
      date: day.toISOString(),
      label: days <= 7 ? labelFmt.format(day) : days <= 14 ? midFmt.format(day) : shortFmt.format(day),
      value: dayOrders.reduce((sum, o) => sum + orderTotal(o), 0),
      count: dayOrders.length,
    });
  }
  return points;
};

export const topProducts = (state: AppState, limit = 5) => {
  const map = new Map<string, { product: Product; qty: number; amount: number }>();
  for (const order of state.orders) {
    if (order.status === "canceled" || order.status === "draft") continue;
    for (const item of order.items) {
      const product = productById(state, item.productId);
      if (!product) continue;
      const row = map.get(item.productId) ?? { product, qty: 0, amount: 0 };
      row.qty += item.qty;
      row.amount += item.qty * item.price;
      map.set(item.productId, row);
    }
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount).slice(0, limit);
};

export const salesRanking = (state: AppState) =>
  state.salespeople
    .map((person) => {
      const orders = state.orders.filter(
        (o) => o.salesId === person.id && o.status !== "canceled" && o.status !== "draft",
      );
      const value = orders.reduce((sum, o) => sum + orderTotal(o), 0);
      return { person, value, count: orders.length, progress: person.target ? Math.min(100, Math.round((value / person.target) * 100)) : 0 };
    })
    .sort((a, b) => b.value - a.value);

export const salesPerformance = (state: AppState, person: Salesperson) => {
  const orders = state.orders.filter(
    (o) => o.salesId === person.id && o.status !== "canceled" && o.status !== "draft",
  );
  const value = orders.reduce((sum, o) => sum + orderTotal(o), 0);
  const debt = state.customers
    .filter((c) => c.ownerId === person.id)
    .reduce((sum, c) => sum + Math.max(0, customerDebt(state, c.id)), 0);
  return { value, count: orders.length, debt, progress: Math.min(100, Math.round((value / person.target) * 100)) };
};

export const lowStockProducts = (state: AppState) =>
  state.products
    .filter((p) => p.stock <= p.minStock)
    .sort((a, b) => a.stock / Math.max(1, a.minStock) - b.stock / Math.max(1, b.minStock));

export const expiringProducts = (state: AppState, withinDays = 35) => {
  const now = new Date();
  return state.products
    .filter((p) => p.expiry)
    .map((p) => ({ product: p, days: Math.round((new Date(p.expiry as string).getTime() - now.getTime()) / 86_400_000) }))
    .filter((row) => row.days <= withinDays)
    .sort((a, b) => a.days - b.days);
};

export const topDebtors = (state: AppState, limit = 6) =>
  state.customers
    .map((customer) => ({
      customer,
      debt: customerDebt(state, customer.id),
      usage: customer.creditLimit
        ? Math.min(100, Math.round((Math.max(0, customerDebt(state, customer.id)) / customer.creditLimit) * 100))
        : 0,
    }))
    .filter((row) => row.debt > 0)
    .sort((a, b) => b.debt - a.debt)
    .slice(0, limit);

export const categoryShare = (state: AppState) => {
  const map = new Map<string, number>();
  for (const order of state.orders) {
    if (order.status === "canceled" || order.status === "draft") continue;
    for (const item of order.items) {
      const product = productById(state, item.productId);
      if (!product) continue;
      map.set(product.category, (map.get(product.category) ?? 0) + item.qty * item.price);
    }
  }
  const palette = ["#147152", "#2f7fbf", "#c2703a", "#8b5cf6", "#0f766e", "#d97706", "#64748b", "#be185d"];
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, value], i) => ({ label, value, color: palette[i % palette.length] }));
};

export const inventoryValue = (state: AppState) =>
  state.products.reduce((sum, p) => sum + p.stock * p.cost, 0);

export const dashboardKpis = (state: AppState) => {
  const now = new Date();
  const today = state.orders.filter(
    (o) => sameDay(o.createdAt, now) && o.status !== "canceled" && o.status !== "draft",
  );
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const month = state.orders.filter(
    (o) =>
      new Date(o.createdAt) >= monthStart &&
      o.status !== "canceled" &&
      o.status !== "draft",
  );
  const delivered = state.orders.filter((o) => o.status === "delivered");
  const open = state.orders.filter((o) => ACTIVE_STATUSES.includes(o.status) || o.status === "draft");
  const activeCustomerIds = new Set(
    state.orders
      .filter((o) => o.status !== "canceled" && new Date(o.createdAt) >= new Date(now.getTime() - 30 * 86_400_000))
      .map((o) => o.customerId),
  );
  return {
    todaySales: today.reduce((sum, o) => sum + orderTotal(o), 0),
    todayCount: today.length,
    monthSales: month.reduce((sum, o) => sum + orderTotal(o), 0),
    monthCount: month.length,
    openCount: open.length,
    openValue: open.reduce((sum, o) => sum + orderTotal(o), 0),
    deliveredCount: delivered.length,
    deliveredValue: delivered.reduce((sum, o) => sum + orderTotal(o), 0),
    debt: totalDebt(state),
    customers: state.customers.length,
    activeCustomers: activeCustomerIds.size,
    avgBasket:
      month.length > 0 ? Math.round(month.reduce((sum, o) => sum + orderTotal(o), 0) / month.length) : 0,
    units: month.reduce((sum, o) => sum + orderUnits(o), 0),
  };
};

export const agingBuckets = (state: AppState) => {
  const now = new Date();
  const buckets = [
    { label: "۰ تا ۱۵ روز", min: 0, max: 15, amount: 0, color: "#147152" },
    { label: "۱۶ تا ۳۰ روز", min: 16, max: 30, amount: 0, color: "#42a780" },
    { label: "۳۱ تا ۶۰ روز", min: 31, max: 60, amount: 0, color: "#d97706" },
    { label: "بیش از ۶۰ روز", min: 61, max: 100000, amount: 0, color: "#e11d48" },
  ];
  for (const order of state.orders) {
    if (!INVOICED_STATUSES.includes(order.status)) continue;
    const age = Math.round((now.getTime() - new Date(order.createdAt).getTime()) / 86_400_000);
    const bucket = buckets.find((b) => age >= b.min && age <= b.max) ?? buckets[buckets.length - 1];
    bucket.amount += orderTotal(order);
  }
  const paid = state.payments.reduce((sum, p) => sum + p.amount, 0);
  const total = buckets.reduce((sum, b) => sum + b.amount, 0);
  const factor = total > 0 ? Math.max(0, total - paid) / total : 0;
  return {
    buckets: buckets.map((b) => ({ ...b, amount: Math.round(b.amount * factor) })),
    total: Math.round(total * factor),
  };
};

export const todayRoute = (state: AppState, driverId: string) =>
  state.orders
    .filter((o) => o.driverId === driverId && ["loaded", "delivering", "confirmed"].includes(o.status))
    .sort((a, b) => {
      const rank = { delivering: 0, loaded: 1, confirmed: 2 } as Record<string, number>;
      return rank[a.status] - rank[b.status] || orderTotal(b) - orderTotal(a);
    });

export const statusCounts = (orders: Order[]) => {
  const counts: Record<OrderStatus, number> = {
    draft: 0,
    confirmed: 0,
    loaded: 0,
    delivering: 0,
    delivered: 0,
    canceled: 0,
  };
  for (const o of orders) counts[o.status] += 1;
  return counts;
};
