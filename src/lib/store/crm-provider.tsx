"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { buildSeed } from "../domain/seed-data";
import type {
  AppState,
  Customer,
  CustomerInput,
  NewOrderInput,
  NewPaymentInput,
  Order,
  OrderStatus,
  Payment,
  Product,
  Role,
} from "../domain/types";

const STORAGE_KEY = "parmis-crm-v2";

export const emptyState: AppState = {
  products: [],
  customers: [],
  orders: [],
  payments: [],
  salespeople: [],
  drivers: [],
  activities: [],
  session: null,
};

const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export type ToastKind = "success" | "error" | "info";
export interface Toast {
  id: string;
  message: string;
  kind: ToastKind;
}

export interface CurrentUser {
  name: string;
  subtitle: string;
  role: Role;
  userId: string;
}

interface CrmContextValue {
  state: AppState;
  ready: boolean;
  toasts: Toast[];
  currentUser: CurrentUser | null;
  notify: (message: string, kind?: ToastKind) => void;
  login: (role: Role, userId?: string) => void;
  logout: () => void;
  addCustomer: (input: CustomerInput) => Customer;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  createOrder: (input: NewOrderInput) => { ok: boolean; error?: string; order?: Order };
  setOrderStatus: (id: string, status: OrderStatus) => void;
  assignDriver: (orderId: string, driverId: string | null) => void;
  addPayment: (input: NewPaymentInput) => void;
  adjustStock: (productId: string, delta: number) => void;
  saveProduct: (product: Product) => void;
  resetDemo: () => void;
}

const CrmContext = createContext<CrmContextValue | null>(null);

const mergeState = (parsed: Partial<AppState> | null): AppState => {
  if (!parsed) return buildSeed();
  return {
    products: Array.isArray(parsed.products) ? parsed.products : [],
    customers: Array.isArray(parsed.customers) ? parsed.customers : [],
    orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    payments: Array.isArray(parsed.payments) ? parsed.payments : [],
    salespeople: Array.isArray(parsed.salespeople) ? parsed.salespeople : [],
    drivers: Array.isArray(parsed.drivers) ? parsed.drivers : [],
    activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    session: parsed.session ?? null,
  };
};

export function CrmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(emptyState);
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as Partial<AppState>) : null;
      const next = mergeState(parsed);
      if (!parsed) next.session = null;
      setState(next);
    } catch {
      setState(buildSeed());
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or unavailable */
    }
  }, [state, ready]);

  const notify = useCallback((message: string, kind: ToastKind = "success") => {
    const id = uid("toast");
    setToasts((prev) => [...prev, { id, message, kind }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  const pushActivity = (s: AppState, kind: AppState["activities"][number]["kind"], text: string): AppState => {
    const actor = s.session?.role ?? "manager";
    const actorName =
      actor === "manager"
        ? "مدیریت"
        : actor === "sales"
          ? s.salespeople.find((p) => p.id === s.session?.userId)?.name ?? "فروشنده"
          : actor === "driver"
            ? s.drivers.find((d) => d.id === s.session?.userId)?.name ?? "راننده"
            : "انبار";
    return {
      ...s,
      activities: [
        { id: uid("act"), at: new Date().toISOString(), kind, text, actor: actorName },
        ...s.activities,
      ].slice(0, 80),
    };
  };

  const currentUser = useMemo<CurrentUser | null>(() => {
    const session = state.session;
    if (!session) return null;
    if (session.role === "manager")
      return { name: "کیوان پارمیس", subtitle: "مدیرعامل • دسترسی کامل", role: "manager", userId: session.userId };
    if (session.role === "sales") {
      const person = state.salespeople.find((p) => p.id === session.userId);
      return {
        name: person?.name ?? "فروشنده",
        subtitle: person?.region ?? "",
        role: "sales",
        userId: session.userId,
      };
    }
    if (session.role === "driver") {
      const driver = state.drivers.find((d) => d.id === session.userId);
      return {
        name: driver?.name ?? "راننده",
        subtitle: driver?.vehicle ?? "",
        role: "driver",
        userId: session.userId,
      };
    }
    return { name: "فرید حسینی", subtitle: "انباردار مرکزی", role: "warehouse", userId: "w1" };
  }, [state.session, state.salespeople, state.drivers]);

  const login = useCallback((role: Role, userId?: string) => {
    setState((s) => {
      const fallback =
        role === "manager"
          ? "m1"
          : role === "sales"
            ? s.salespeople[0]?.id ?? "s1"
            : role === "driver"
              ? s.drivers[0]?.id ?? "d1"
              : "w1";
      return { ...s, session: { role, userId: userId ?? fallback } };
    });
  }, []);

  const logout = useCallback(() => {
    setState((s) => ({ ...s, session: null }));
  }, []);

  const addCustomer = useCallback((input: CustomerInput) => {
    let created: Customer | null = null;
    setState((s) => {
      const nextNumber = 1040 + s.customers.length;
      const customer: Customer = {
        ...input,
        id: uid("cus"),
        code: `CUS-${nextNumber}`,
        createdAt: new Date().toISOString(),
      };
      created = customer;
      return pushActivity(
        { ...s, customers: [customer, ...s.customers] },
        "customer",
        `مشتری جدید «${customer.name}» در منطقه ${customer.area} ثبت شد`,
      );
    });
    return (
      created ?? {
        ...input,
        id: uid("cus"),
        code: "CUS-NEW",
        createdAt: new Date().toISOString(),
      }
    );
  }, []);

  const updateCustomer = useCallback((id: string, patch: Partial<Customer>) => {
    setState((s) => ({
      ...s,
      customers: s.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const createOrder = useCallback((input: NewOrderInput) => {
    if (!input.items.length) return { ok: false, error: "حداقل یک کالا برای سفارش انتخاب کنید." };
    let error: string | undefined;
    let created: Order | undefined;
    setState((s) => {
      const reservedByProduct = new Map<string, number>();
      for (const order of s.orders) {
        if (!["confirmed", "loaded", "delivering"].includes(order.status)) continue;
        for (const item of order.items) {
          reservedByProduct.set(item.productId, (reservedByProduct.get(item.productId) ?? 0) + item.qty);
        }
      }
      for (const item of input.items) {
        const product = s.products.find((p) => p.id === item.productId);
        if (!product) {
          error = "کالای انتخاب‌شده یافت نشد.";
          return s;
        }
        if (input.reserve) {
          const available = product.stock - (reservedByProduct.get(item.productId) ?? 0);
          if (item.qty > available) {
            error = `موجودی قابل فروش «${product.name}» کافی نیست (${available} ${product.unit}).`;
            return s;
          }
        }
      }
      const number = 1480 + s.orders.length;
      const customer = s.customers.find((c) => c.id === input.customerId);
      const order: Order = {
        id: uid("order"),
        code: `INV-${number}`,
        customerId: input.customerId,
        salesId: input.salesId,
        driverId: input.driverId ?? null,
        items: input.items.map((i) => ({ ...i })),
        status: input.reserve ? "confirmed" : "draft",
        createdAt: new Date().toISOString(),
        deliveryDate: input.deliveryDate,
        deliveredAt: null,
        method: input.method,
        note: input.note,
      };
      created = order;
      return pushActivity(
        { ...s, orders: [order, ...s.orders] },
        "order",
        `سفارش ${order.code} برای ${customer?.name ?? "مشتری"} با ${input.items.length} ردیف کالا ${input.reserve ? "ثبت و موجودی رزرو شد" : "به‌صورت پیش‌نویس ثبت شد"}`,
      );
    });
    if (error) return { ok: false, error };
    return { ok: true, order: created };
  }, []);

  const setOrderStatus = useCallback((id: string, status: OrderStatus) => {
    setState((s) => {
      const order = s.orders.find((o) => o.id === id);
      if (!order || order.status === status) return s;
      let products = s.products;
      if (status === "delivered") {
        products = s.products.map((p) => {
          const qty = order.items
            .filter((i) => i.productId === p.id)
            .reduce((sum, i) => sum + i.qty, 0);
          return qty ? { ...p, stock: Math.max(0, p.stock - qty) } : p;
        });
      }
      const orders = s.orders.map((o) =>
        o.id === id
          ? {
              ...o,
              status,
              deliveredAt: status === "delivered" ? new Date().toISOString() : o.deliveredAt,
            }
          : o,
      );
      const customer = s.customers.find((c) => c.id === order.customerId);
      const labels: Record<OrderStatus, string> = {
        draft: "پیش‌نویس",
        confirmed: "تایید و رزرو موجودی",
        loaded: "بارگیری شد",
        delivering: "در مسیر مشتری",
        delivered: "تحویل مشتری شد",
        canceled: "لغو شد",
      };
      const kind = status === "delivered" ? "delivery" : status === "canceled" ? "stock" : "order";
      return pushActivity(
        { ...s, products, orders },
        kind,
        `فاکتور ${order.code} (${customer?.name ?? "مشتری"}) ${labels[status]}`,
      );
    });
  }, []);

  const assignDriver = useCallback((orderId: string, driverId: string | null) => {
    setState((s) => {
      const order = s.orders.find((o) => o.id === orderId);
      const driver = s.drivers.find((d) => d.id === driverId);
      const next = {
        ...s,
        orders: s.orders.map((o) => (o.id === orderId ? { ...o, driverId } : o)),
      };
      return pushActivity(
        next,
        "delivery",
        driver
          ? `فاکتور ${order?.code ?? ""} به راننده ${driver.name} تخصیص یافت`
          : `راننده فاکتور ${order?.code ?? ""} حذف شد`,
      );
    });
  }, []);

  const addPayment = useCallback((input: NewPaymentInput) => {
    setState((s) => {
      const payment: Payment = {
        id: uid("pay"),
        customerId: input.customerId,
        salesId: input.salesId,
        amount: input.amount,
        method: input.method,
        note: input.note,
        createdAt: new Date().toISOString(),
        orderId: input.orderId ?? null,
      };
      const customer = s.customers.find((c) => c.id === input.customerId);
      return pushActivity(
        { ...s, payments: [payment, ...s.payments] },
        "payment",
        `دریافت ${new Intl.NumberFormat("fa-IR").format(Math.round(input.amount))} تومان (${input.method}) از ${customer?.name ?? "مشتری"}`,
      );
    });
  }, []);

  const adjustStock = useCallback((productId: string, delta: number) => {
    setState((s) => {
      const product = s.products.find((p) => p.id === productId);
      if (!product) return s;
      const nextStock = Math.max(0, product.stock + delta);
      return pushActivity(
        { ...s, products: s.products.map((p) => (p.id === productId ? { ...p, stock: nextStock } : p)) },
        "stock",
        `موجودی «${product.name}» ${delta > 0 ? "افزایش" : "کاهش"} یافت و به ${nextStock} ${product.unit} رسید`,
      );
    });
  }, []);

  const saveProduct = useCallback((product: Product) => {
    setState((s) => {
      const exists = s.products.some((p) => p.id === product.id);
      return pushActivity(
        {
          ...s,
          products: exists
            ? s.products.map((p) => (p.id === product.id ? product : p))
            : [{ ...product, id: product.id || uid("prod") }, ...s.products],
        },
        "stock",
        exists ? `اطلاعات کالای «${product.name}» به‌روزرسانی شد` : `کالای جدید «${product.name}» به انبار اضافه شد`,
      );
    });
  }, []);

  const resetDemo = useCallback(() => {
    setState((s) => ({ ...buildSeed(), session: s.session }));
  }, []);

  const value = useMemo<CrmContextValue>(
    () => ({
      state,
      ready,
      toasts,
      currentUser,
      notify,
      login,
      logout,
      addCustomer,
      updateCustomer,
      createOrder,
      setOrderStatus,
      assignDriver,
      addPayment,
      adjustStock,
      saveProduct,
      resetDemo,
    }),
    [
      state,
      ready,
      toasts,
      currentUser,
      notify,
      login,
      logout,
      addCustomer,
      updateCustomer,
      createOrder,
      setOrderStatus,
      assignDriver,
      addPayment,
      adjustStock,
      saveProduct,
      resetDemo,
    ],
  );

  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
}

export function useCrm() {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error("useCrm must be used inside CrmProvider");
  return ctx;
}
